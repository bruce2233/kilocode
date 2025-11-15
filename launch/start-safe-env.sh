#!/bin/bash

# Kilo Code 安全开发环境启动脚本

set -e

echo "🚀 正在启动Kilo Code安全开发环境..."

# 检查Docker是否安装
if ! command -v docker &> /dev/null; then
    echo "❌ Docker未安装，请先安装Docker"
    exit 1
fi

# 检查Docker Compose是否安装
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose未安装，请先安装Docker Compose"
    exit 1
fi

# 检查代理设置
if [ -n "$http_proxy" ] || [ -n "$https_proxy" ]; then
    echo "🔧 检测到代理设置，将使用代理构建镜像"
    export DOCKER_BUILDKIT=0
fi

# 构建并启动容器
echo "📦 构建Docker镜像..."
docker-compose build

echo "🏃 启动容器..."
docker-compose up -d

echo "⏳ 等待容器启动..."
sleep 5

# 检查容器状态
if docker ps | grep -q kilo-code-project; then
    echo "✅ 容器启动成功！"
    echo ""
    echo "🎯 使用方法："
    echo "   1. 进入容器: docker exec -it kilo-code-project bash"
    echo "   2. 在容器内使用Kilo Code进行开发"
    echo "   3. 所有文件更改会自动同步到本地"
    echo "   4. 退出容器: exit"
    echo ""
    echo "🛑 停止环境: docker-compose down"
    echo "🧹 清理环境: docker-compose down -v"
else
    echo "❌ 容器启动失败，请检查错误信息"
    exit 1
fi