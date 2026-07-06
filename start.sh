#!/bin/sh
# 周公解梦 - 启动脚本

# AI 配置
export AI_BASE_URL=https://www.shenve10.com/v1/chat/completions
export AI_API_KEY=sk-qcqS46fw2FY2xNj4e4yBDmNxbhX2iSsPVlZN7pQOsQY2hM5Q
export AI_MODEL=gpt-5.5

# 虾壳 OpenAPI 配置
export XIAKE_BASE_URL=https://www.sharkai.club/api
export XIAKE_APP_KEY=63f8ea86-8e25-4948-a8ca-308d62ec1bf6
export XIAKE_APP_SECRET=278733627a389dd5ebc6b52b0f894cb2977bb11ea59fe57aea64ecd0daffd342

# JWT 密钥
export JWT_SECRET=meng-dream-jwt-2026-xiake-secret

cd /home/LYHM/meng-dev
npx next start -p 8100
