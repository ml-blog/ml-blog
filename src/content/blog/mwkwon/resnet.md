---
title: "ResNet: 잔차 연결로 깊은 네트워크 학습하기"
description: "152층까지 쌓아도 학습되는 잔차 학습 구조 정리"
date: 2026-11-13T09:00:00+09:00
author: mwkwon
categories: ["Computer Vision"]
tags: ["cnn", "resnet"]
paper:
  title: "Deep Residual Learning for Image Recognition"
  authors: "He et al."
  year: 2015
  venue: "CVPR 2016"
  url: "https://arxiv.org/abs/1512.03385"
draft: false
---

층을 깊게 쌓으면 오히려 학습 오차가 커지는 퇴화 문제를 잔차 연결로 풀었다. #cnn

![잔차 블록 개념도](/images/posts/resnet.svg)

## 잔차 블록

$$
y = \mathcal{F}(x, \{W_i\}) + x
$$

## 결과

ImageNet top-5 오차 3.57%로 ILSVRC 2015 분류 부문 1위를 했다.

```python
class BasicBlock(nn.Module):
    def forward(self, x):
        out = self.relu(self.bn1(self.conv1(x)))
        out = self.bn2(self.conv2(out))
        return self.relu(out + x)
```
