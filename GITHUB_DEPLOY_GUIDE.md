# Git部署指南 - 解决认证问题

## 问题原因
Git需要认证才能推送到GitHub仓库。以下是几种解决方案：

## 方案一：使用Personal Access Token（推荐）

### 1. 创建GitHub Token
1. 登录GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
2. 点击 "Generate new token"
3. 设置权限：
   - ✅ repo (完整仓库访问权限)
   - ✅ workflow (如果需要Actions)
4. 复制生成的token（只显示一次）

### 2. 配置Git并推送
```bash
cd /home/dev/.openclaw/workspace/skills/intelligent-search

# 移除错误的远程仓库
git remote remove origin

# 使用token添加远程仓库（将YOUR_TOKEN替换为实际token）
git remote add origin https://YOUR_TOKEN@github.com/smallken/openclaw-skills.git

# 推送
git push -u origin master
```

## 方案二：使用SSH密钥（更安全）

### 1. 生成SSH密钥
```bash
# 生成新的SSH密钥
ssh-keygen -t rsa -b 4096 -C "openclaw@dev-server" -f ~/.ssh/openclaw_id_rsa

# 查看公钥并复制
cat ~/.ssh/openclaw_id_rsa.pub
```

### 2. 添加到GitHub
1. 登录GitHub → Settings → SSH and GPG keys → New SSH key
2. 粘贴公钥内容
3. 设置标题（如：OpenClaw Dev Server）

### 3. 配置并推送
```bash
cd /home/dev/.openclaw/workspace/skills/intelligent-search

# 使用SSH推送
git remote remove origin
git remote add origin git@github.com:smallken/openclaw-skills.git
git push -u origin master
```

## 方案三：使用GitHub CLI（现代方案）

### 1. 安装GitHub CLI
```bash
# Ubuntu/Debian
curl -fsSL https://cli.github.com/packages/github-cli-archive-latest.tar.gz | tar xz
cd gh-cli-*
sudo mv gh /usr/local/bin/

# 配置认证
gh auth login

# 推送（需要先创建仓库）
gh repo create smallken/openclaw-skills --public
cd /home/dev/.openclaw/workspace/skills/intelligent-search
git init
git add .
git commit -m "Add intelligent search v3.0"
git remote add origin git@github.com:smallken/openclaw-skills.git
git push -u origin master
```

## 方案四：不推送到GitHub，直接使用

### 1. 打包下载
```bash
# 创建下载包
tar -czf ~/intelligent-search.tar.gz -C /home/dev/.openclaw/workspace/skills/ intelligent-search/

# 提供下载链接（例如通过网页、邮件等）
echo "下载链接: http://your-server.com/intelligent-search.tar.gz"
```

### 2. 使用scp传输
```bash
# 新服务器直接从当前服务器复制
scp /home/dev/.openclaw/workspace/skills/intelligent-search/* user@newserver:/tmp/intelligent-search/

# 在新服务器上解压并部署
ssh user@newserver 'cd /tmp/intelligent-search && tar -xzf intelligent-search.tar.gz && ./deploy.sh'
```

## 推荐方案

### 对于个人使用
推荐使用**方案四**（直接打包下载），最简单。

### 对于团队协作
推荐使用**方案二**（SSH密钥），最安全且适合长期使用。

### 快速验证
无论使用哪种方案，部署后都可以在新环境中运行：
```bash
cd /path/to/deployed/skills/intelligent-search
./search-v3.sh test
```

## 自动化脚本示例

创建一个完整的部署脚本：
```bash
#!/bin/bash
# deploy-github.sh

echo "🚀 部署智能搜索到GitHub..."

# 检查参数
TOKEN="$1"
if [ -z "$TOKEN" ]; then
    echo "用法: $0 <github-token>"
    exit 1
fi

cd /home/dev/.openclaw/workspace/skills/intelligent-search

# Git配置
git init
git add .
git commit -m "Deploy intelligent search v3.0"

# 远程仓库配置
git remote add origin https://$TOKEN@github.com/smallken/openclaw-skills.git

# 推送
git branch -M master
git push -u origin master

echo "✅ 部署完成！"
echo "📍 GitHub仓库: https://github.com/smallken/openclaw-skills.git"
```

使用方法：
```bash
./deploy-github.sh ghp_xxxxxxxxxxxxxxxxxxxx
```