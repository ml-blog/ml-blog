---
title: "LoRA: 적은 파라미터로 대형 모델 미세조정하기"
description: "가중치 변화를 저랭크 행렬로 근사해 학습 파라미터를 줄이는 LoRA 정리"
date: 2026-11-27T09:00:00+09:00
author: khroh
categories: ["NLP"]
tags: ["fine-tuning", "llm"]
paper:
  title: "LoRA: Low-Rank Adaptation of Large Language Models"
  authors: "Hu et al."
  year: 2021
  venue: "ICLR 2022"
  url: "https://arxiv.org/abs/2106.09685"
draft: false
---

LoRA는 사전학습 가중치를 고정하고, 변화량만 저랭크 행렬 두 개로 학습한다. #peft

![LoRA 구조](/images/posts/lora.svg)

## 방법

$$
W = W_0 + \Delta W = W_0 + BA, \quad B \in \mathbb{R}^{d \times r},\ A \in \mathbb{R}^{r \times k}
$$

랭크 $r$은 보통 4~16으로 둔다. GPT-3 175B 기준 학습 파라미터가 1만 분의 1로 줄었다.

## 구현 메모

```python
class LoRALinear(torch.nn.Module):
    def __init__(self, base, r=8, alpha=16):
        super().__init__()
        self.base = base
        self.A = torch.nn.Parameter(torch.randn(r, base.in_features) * 0.01)
        self.B = torch.nn.Parameter(torch.zeros(base.out_features, r))
        self.scale = alpha / r

    def forward(self, x):
        return self.base(x) + (x @ self.A.T @ self.B.T) * self.scale
```

## 정리

추론 시에는 $BA$를 $W_0$에 더해 두면 지연이 늘지 않는다.
