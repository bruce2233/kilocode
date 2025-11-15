# 使用官方Node.js镜像作为基础
FROM node:18-slim

# 设置代理参数
ARG http_proxy
ARG https_proxy
ARG HTTP_PROXY
ARG HTTPS_PROXY

# 设置环境变量
ENV http_proxy=$http_proxy
ENV https_proxy=$https_proxy
ENV HTTP_PROXY=$HTTP_PROXY
ENV HTTPS_PROXY=$HTTPS_PROXY

# 设置非root用户
RUN groupadd -r kilo && useradd -r -g kilo kilo

# 安装必要的工具
RUN apt-get update && apt-get install -y \
    git \
    curl \
    vim \
    sudo \
    && rm -rf /var/lib/apt/lists/*

# 配置sudo，允许kilo用户无需密码执行特定命令
RUN echo "kilo ALL=(ALL) NOPASSWD:ALL" >> /etc/sudoers

# 创建工作目录
WORKDIR /workspace

# 更改目录所有者
RUN chown -R kilo:kilo /workspace

# 创建kilo用户的家目录并设置权限
RUN mkdir -p /home/kilo && chown -R kilo:kilo /home/kilo

# 切换到非root用户
USER kilo

# 设置npm全局安装路径
ENV NPM_CONFIG_PREFIX=/workspace/.npm-global
ENV PATH=$PATH:/workspace/.npm-global/bin

# 创建npm全局目录
RUN mkdir -p /workspace/.npm-global && \
    git config --global init.default-branch main

# 默认命令
CMD ["/bin/bash"]