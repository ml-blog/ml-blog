---
title: "Attention Is All You Need 리뷰"
description: "순환 구조 없이 어텐션만으로 시퀀스를 처리하는 트랜스포머를 정리했다."
date: 2026-11-20T09:00:00+09:00
author: khroh
categories: ["NLP"]
tags: ["transformer", "attention"]
paper:
  title: "Attention Is All You Need"
  authors: "Vaswani et al."
  year: 2017
  venue: "NeurIPS"
  url: "https://arxiv.org/abs/1706.03762"
draft: false
---

트랜스포머는 RNN 없이 어텐션만으로 문장을 인코딩한다. 이번 주는 이 구조를 #transformer 관점에서 다시 정리했다.

![셀프 어텐션 개념도](/images/posts/attention.svg)

## 핵심 아이디어

쿼리·키·값으로 가중합을 계산하는 Scaled Dot-Product Attention이 기본 단위다.

$$
\mathrm{Attention}(Q, K, V) = \mathrm{softmax}\left(\frac{QK^\top}{\sqrt{d_k}}\right) V
$$

$\sqrt{d_k}$로 나누는 이유는 내적 값이 커지면 softmax 기울기가 작아지기 때문이다.

### 멀티헤드 어텐션

헤드를 여러 개 두면 서로 다른 부분 공간의 관계를 동시에 본다.

```python
import torch

def attention(q, k, v):
    d_k = q.size(-1)
    scores = q @ k.transpose(-2, -1) / d_k ** 0.5
    return scores.softmax(dim=-1) @ v
```

## 실험 결과

WMT 2014 영어-독일어 번역에서 BLEU 28.4를 기록했다. 자세한 수치는 [원문](https://arxiv.org/abs/1706.03762)의 Table 2에 있다.

## 생각해 볼 점

- 위치 정보는 사인 함수 인코딩으로 넣는다
- 시퀀스 길이에 대해 연산량이 제곱으로 늘어난다 #efficiency
