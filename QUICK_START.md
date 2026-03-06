# OpenClaw智能搜索技能 - 快速使用指南

## 📦 文件已打包
智能搜索技能已打包为：`~/intelligent-search-v3.0.tar.gz` (16K)

## 🚀 快速部署到新服务器

### 方法一：直接传输（推荐）
```bash
# 1. 传输到新服务器
scp ~/intelligent-search-v3.0.tar.gz user@newserver:/tmp/

# 2. 在新服务器执行
ssh user@newserver '
cd /tmp
tar -xzf intelligent-search-v3.0.tar.gz
cd intelligent-search
./deploy.sh
'
```

### 方法二：使用HTTP下载
```bash
# 1. 放到web目录
cp ~/intelligent-search-v3.0.tar.gz /var/www/html/

# 2. 提供下载链接
echo "下载地址: http://your-server.com/intelligent-search-v3.0.tar.gz"
```

### 方法三：不使用GitHub（最简单）
如果只是自己用，不需要GitHub：
```bash
# 直接在其他位置使用
mkdir -p ~/.openclaw/workspace/skills/
tar -xzf ~/intelligent-search-v3.0.tar.gz -C ~/.openclaw/workspace/skills/
~/.openclaw/workspace/skills/intelligent-search/search-v3.sh search "测试内容"
```

## 📋 使用说明

### 在OpenClaw中集成（如果需要）
编辑 `~/.openclaw/openclaw.json` 添加：
```json
{
  "skills": {
    "enabled": true,
    "paths": [
      "/home/dev/.openclaw/workspace/skills/intelligent-search"
    ]
  }
}
```

### 直接使用技能
```bash
# 搜索测试
~/.openclaw/workspace/skills/intelligent-search/search-v3.sh search "OpenClaw教程"

# 任务处理
~/.openclaw/workspace/skills/intelligent-search/search-v3.sh task "帮我安装Docker"

# 测试部署
~/.openclaw/workspace/skills/intelligent-search/deploy.sh
```

## 🔧 故障排除

### 如果找不到命令
确保脚本有执行权限：
```bash
chmod +x ~/.openclaw/workspace/skills/intelligent-search/search-v3.sh
chmod +x ~/.openclaw/workspace/skills/intelligent-search/deploy.sh
```

### 如果搜索没有结果
1. 检查网络连接
2. 验证智谱API密钥
3. 查看日志输出

## 🎯 技能特性

- ✅ 智能搜索引擎选择
- ✅ jina.ai内容预览
- ✅ 任务自动处理
- ✅ 香港服务器优化
- ✅ 成本统计展示

现在你可以轻松地在任何OpenClaw部署中复用这个智能搜索功能！