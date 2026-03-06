# OpenClaw智能搜索集成指南

## 方案一：创建OpenClaw技能（推荐）

将智能搜索创建为OpenClaw原生技能，用户可以直接通过对话触发：

### 1. 创建技能配置文件
创建 `/home/dev/.openclaw/workspace/skills/intelligent-search/skill.json`：

```json
{
  "name": "intelligent-search",
  "description": "终极智能搜索 - 智谱+Jina.ai智能组合",
  "version": "3.0",
  "author": "OpenClaw User",
  "main": "search-v3.sh",
  "triggers": [
    {
      "pattern": "^搜索\\s+",
      "command": "search",
      "extract": "full_match"
    },
    {
      "pattern": "^帮我\\s+",
      "command": "task",
      "extract": "full_match"
    },
    {
      "pattern": "^查看第\\d+个",
      "command": "fetch",
      "extract": "group"
    },
    {
      "pattern": "^全部链接",
      "command": "listAll",
      "extract": "full_match"
    }
  ],
  "permissions": ["network", "mcp:zhipu-web-search"],
  "environment": {
    "ZHIPU_API_KEY": "df28f0721cb446de932329560efcf13a.NP2bUhACztpoODWh"
  }
}
```

### 2. 添加到OpenClaw配置
在 `~/.openclaw/openclaw.json` 的 skills 部分添加：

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

### 3. 使用方式
用户在Telegram中直接说：
- `搜索最新AI资讯`
- `帮我安装Docker`
- `查看第2个结果`
- `全部链接`

## 方案二：通过斜杠命令（更灵活）

### 1. 创建命令快捷方式
让OpenClaw agent 监听斜杠命令：

```bash
# 在Telegram中直接使用
/isearch OpenClaw教程
/itask 帮我部署Nginx
/ifetch session_123 2
```

### 2. 自动响应机制
创建一个监听agent，当检测到搜索请求时自动调用：

```javascript
// 在 SOUL.md 或 AGENT.md 中定义：
if (message.includes('搜索') || message.includes('帮我')) {
    return await intelligentSearch(message);
}
```

## 方案三：对话触发（最自然）

### 1. 设置自动触发规则
```javascript
// 监听所有消息，智能判断
async function handleMessage(message) {
    // 判断是否是搜索请求
    if (isSearchRequest(message)) {
        return await intelligentSearch(message);
    }
    
    // 判断是否是任务请求
    if (isTaskRequest(message)) {
        return await handleTask(message);
    }
    
    // 普通对话
    return await normalChat(message);
}
```

## 2. 如何在其他OpenClaw部署中复用？

### 步骤1：打包技能
```bash
# 创建便携包
tar -czf intelligent-search-v3.tar.gz \
  /home/dev/.openclaw/workspace/skills/intelligent-search/

# 或创建安装脚本
cat > install-intelligent-search.sh << 'EOF'
#!/bin/bash
echo "安装终极智能搜索技能..."

# 创建目录
mkdir -p \$HOME/.openclaw/workspace/skills/intelligent-search

# 复制文件
cp -r * \$HOME/.openclaw/workspace/skills/intelligent-search/

# 设置权限
chmod +x \$HOME/.openclaw/workspace/skills/intelligent-search/search-v3.sh

echo "安装完成！"
EOF
```

### 步骤2：一键部署脚本
```bash
#!/bin/bash
# deploy-intelligent-search.sh

echo "🚀 部署终极智能搜索到新OpenClaw..."

# 1. 检测环境
if ! command -v openclaw &> /dev/null; then
    echo "❌ OpenClaw未安装，请先安装"
    exit 1
fi

# 2. 创建技能目录
SKILL_DIR="\$HOME/.openclaw/workspace/skills/intelligent-search"
mkdir -p \$SKILL_DIR

# 3. 下载或复制技能文件
if [ -f "intelligent-search-v3.tar.gz" ]; then
    echo "📦 解压技能包..."
    tar -xzf intelligent-search-v3.tar.gz -C \$SKILL_DIR
else
    echo "📁 复制本地技能..."
    cp -r * \$SKILL_DIR/
fi

# 4. 配置权限
chmod +x \$SKILL_DIR/search-v3.sh

# 5. 更新OpenClaw配置
echo "⚙️ 更新OpenClaw配置..."
# 这里需要编辑 ~/.openclaw/openclaw.json

echo "✅ 部署完成！重启OpenClaw后生效"
```

## 3. 实际使用示例

### 日常对话触发
```
用户: 搜索今天的北京天气
OpenClaw: 🔍 智能搜索：今天的北京天气
        [返回搜索结果 + 预览]
用户: 查看第2个结果
OpenClaw: [返回第2个结果的完整内容]
```

### 任务自动处理
```
用户: 帮我在Ubuntu上安装Node.js
OpenClaw: 🔧 任务分析：安装任务
        [提供安装步骤和命令]
用户: 确认安装
OpenClaw: [执行安装命令并返回结果]
```

### 批量操作
```
用户: 搜索所有关于Docker的教程
OpenClaw: [搜索多个相关教程，去重后返回]
用户: 全部链接
OpenClaw: [返回所有结果的链接列表]
```

## 4. 高级配置

### 自定义搜索引擎优先级
```javascript
// 在配置文件中设置
const config = {
    engines: {
        primary: 'search_std',      // 主引擎
        secondary: 'search_pro_sogou', // 辅助引擎
        fallback: 'search_std'        // 备用引擎
    },
    rules: {
        hkOnlyUseStd: true,       // 香港只用基础版
        alwaysUseMultiple: false, // 是否总是多引擎
        costLimit: 1.00          // 成本限制/天
    }
};
```

### 任务模板
```javascript
// 常见任务模板
const taskTemplates = {
    install: {
        docker: "Docker安装步骤：1. 更新包管理器 2. 添加Docker源 3. 安装Docker...",
        nginx: "Nginx安装：1. 下载 2. 配置 3. 启动..."
    },
    configure: {
        firewall: "防火墙配置：1. 检查状态 2. 开放端口..."
    }
};
```

## 5. 监控和日志

### 使用统计
```javascript
// 记录使用情况
const usageStats = {
    searches: { count: 0, cost: 0 },
    previews: { count: 0, success: 0 },
    tasks: { completed: 0, failed: 0 }
};
```

### 自动优化
```javascript
// 根据使用情况自动优化
function autoOptimize() {
    if (usageStats.previews.success / usageStats.previews.count < 0.5) {
        // 减少预览数量
        maxPreviews = 2;
    }
    
    if (usageStats.searches.cost > 0.5) {
        // 切换到更便宜的引擎
        primaryEngine = 'search_std';
    }
}
```