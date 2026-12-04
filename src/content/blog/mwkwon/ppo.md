---
title: "PPO: 클리핑으로 안정적인 정책 경사 학습"
description: "정책 업데이트 폭을 잘라 학습을 안정시키는 PPO 정리"
date: 2026-11-06T09:00:00+09:00
author: mwkwon
categories: ["Reinforcement Learning"]
tags: ["policy-gradient", "rl"]
paper:
  title: "Proximal Policy Optimization Algorithms"
  authors: "Schulman et al."
  year: 2017
  url: "https://arxiv.org/abs/1707.06347"
draft: false
---

PPO는 TRPO의 신뢰 영역 아이디어를 1차 최적화만으로 구현한다. #rl

![PPO 클리핑 목적 함수](/images/posts/ppo.svg)

## 목적 함수

확률비 $r_t(\theta) = \frac{\pi_\theta(a_t \mid s_t)}{\pi_{\theta_\text{old}}(a_t \mid s_t)}$ 에 대해

$$
L^{\text{CLIP}}(\theta) = \hat{\mathbb{E}}_t\left[\min\left(r_t(\theta)\hat{A}_t,\ \mathrm{clip}(r_t(\theta), 1-\epsilon, 1+\epsilon)\hat{A}_t\right)\right]
$$

## 메모

- $\epsilon = 0.2$가 기본값
- 같은 배치로 여러 에폭 업데이트한다
