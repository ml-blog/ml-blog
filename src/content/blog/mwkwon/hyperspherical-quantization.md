---
title: "Hyperspherical Quantization: 초구 위에서 3값 양자화하기"
description: "가지치기와 재초기화로 실수 가중치를 3값 가중치에 가깝게 밀어 두고 양자화하는 HQ 정리"
date: 2026-12-04T09:00:00+09:00
author: mwkwon
categories: ["Model Compression"]
tags: ["quantization", "pruning"]
paper:
  title: "Hyperspherical Quantization: Toward Smaller and More Accurate Models"
  authors: "Dan Liu, Xi Chen, Chen Ma, Xue Liu"
  year: 2023
  venue: "WACV 2023"
  url: "https://arxiv.org/abs/2212.12653"
draft: false
---

가중치를 $\{-\alpha, 0, +\alpha\}$ 세 값으로만 표현하는 3값(ternary) 양자화는 모델을 크게 줄이지만 정확도가 많이 떨어진다. 이 논문은 양자화 전에 실수 가중치를 3값 가중치와 **방향이 거의 같도록** 미리 만들어 두면 그 손실을 줄일 수 있다고 본다. #quantization

![Hyperspherical Quantization 전체 과정](/images/posts/hyperspherical-quantization.png)

## 왜 초구(hypersphere)인가

3값 양자화는 가중치의 크기는 크게 바꾸지만 부호, 즉 방향은 거의 건드리지 않는다. 그래서 가중치를 단위 벡터로 학습하는 hyperspherical learning을 쓰면, 양자화 전후의 차이를 **코사인 유사도** 하나로 볼 수 있다.

각 열 벡터 $\mathbf{w}_j$가 $\lVert \mathbf{w}_j \rVert_2 = 1$ 을 만족하도록 학습하고, 3값 양자화기도 결과가 단위 노름이 되게 정의한다.

$$
\hat{w}_{ij} =
\begin{cases}
+\dfrac{1}{\sqrt{|I_\Delta|}} & w_{ij} > \Delta \\[4pt]
0 & |w_{ij}| \le \Delta \\[4pt]
-\dfrac{1}{\sqrt{|I_\Delta|}} & w_{ij} < -\Delta
\end{cases}
$$

$|I_\Delta|$는 그 열에서 0이 아닌 값의 개수다. 즉 스케일 $\alpha = 1/\sqrt{|I_\Delta|}$ 가 따로 학습되지 않고 희소도에 따라 정해진다. 이때 두 가중치의 코사인 유사도는

$$
S(\hat{\mathbf{w}}_j, \mathbf{w}_j) = \sum_{i} \frac{|w_{ij}|}{\sqrt{|I_\Delta|}}
$$

이고, 논문은 거리 $D = 1 - \bar{S}$ 를 줄이는 것을 목표로 둔다.

## 방법: 세 단계

1. **Hypersphere 학습**: 모델을 hyperspherical 구조로 사전학습한다.
2. **가지치기 + 재초기화 (전처리)**: 작은 가중치를 잘라내면 남은 값이 커지면서 $S$가 올라간다. 희소도를 0.3에서 0.7까지 조금씩 올리며 자르고, 그때마다 가중치를 $W = \mathrm{Ternary}(W, 0)$ 으로 재초기화한다.
3. **3값 양자화**: STE로 학습하면서 임계값 $\Delta$를 함께 키운다. $\Delta$가 양자화 임계값이자 가지치기 임계값 역할을 동시에 한다.

재초기화가 필요한 이유가 재밌다. weight decay와 학습률 때문에 학습 중 가중치가 0 쪽으로 쏠리는데(**zero-drifting**), 그러면 $S$가 다시 떨어진다. 주기적으로 3값 형태로 리셋해 주면 이 쏠림이 풀린다.

### 임계값 $\Delta$ 갱신

$\Delta$는 0이 아닌 가중치의 그래디언트를 모아서 갱신한다. 학습 초기엔 오차가 커서 $\Delta$가 빠르게 오르고, 수렴할수록 증가가 느려진다. 그 결과 희소도도 학습을 따라 자연스럽게 올라간다.

## 실험 결과 (ImageNet)

| 모델 | 방법 | Top-1 | 크기 | 압축률 |
| --- | --- | --- | --- | --- |
| ResNet-18 | **HQ** | **67.03** | 1.23 MB | 37× |
| ResNet-18 | DKM | 66.7 | 1.49 MB | 30× |
| ResNet-18 | PQF | 66.74 | 1.54 MB | 30× |
| ResNet-18 | **HQ** | **65.48** | 939 KB | 48× |
| ResNet-18 | PQF | 63.33 | 1.04 MB | 43× |
| ResNet-50 | **HQ** | **74.7** | 3.01 MB | 33× |
| ResNet-50 | DKM | 74.5 | 3.32 MB | 29× |

원래 ResNet-18(69.76%)을 45 MB에서 939 KB로 48배 줄이면서 정확도 하락을 약 4%로 막았다. 기존 최고 기록은 43배 압축에 6.4% 하락이었다. 마지막 FC 층을 실수로 두는 일반적인 3값 양자화 비교에서도 ResNet-18 68.5%로 TTQ(66.6%)보다 높다.

## 생각해 볼 점

- DKM 같은 클러스터링 방식은 저장 크기는 작아도 계산할 때 다시 32비트 값으로 풀어야 한다. HQ는 실제 연산도 3값이라 메모리 사용량까지 줄어든다는 점이 핵심 차별점이다.
- 활성값은 16비트로 둔다(W/A = 2/16). 저자들도 3값 활성값 양자화와 결합하는 것을 다음 과제로 꼽았다.
- MobileNetV2처럼 작은 모델에서는 pointwise 층 양자화 손실이 커서 이득이 15배 이상 압축 구간에서만 보인다.
- 가지치기 비율 범위(0.3~0.7)는 선행 연구를 따른 값이라, 다른 구조에서는 다시 찾아야 할 수 있다. #pruning
