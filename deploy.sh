#!/bin/bash

# OpenClaw智能搜索一键部署脚本

echo "🚀 部署终极智能搜索技能到OpenClaw..."

# 检测OpenClaw是否安装
if ! command -v openclaw &> /dev/null; then
    echo "❌ OpenClaw未安装，请先运行: npm i -g openclaw"
    exit 1
fi

# 创建技能目录
SKILL_DIR="$HOME/.openclaw/workspace/skills/intelligent-search"
echo "📁 创建技能目录: $SKILL_DIR"
mkdir -p "$SKILL_DIR"

# 复制技能文件
echo "📋 复制技能文件..."
cp -r /home/dev/.openclaw/workspace/skills/intelligent-search/* "$SKILL_DIR/"

# 设置权限
echo "🔐 设置权限..."
chmod +x "$SKILL_DIR/search-v3.sh"

# 检查OpenClaw配置文件
CONFIG_FILE="$HOME/.openclaw/openclaw.json"
if [ ! -f "$CONFIG_FILE" ]; then
    echo "❌ 配置文件不存在: $CONFIG_FILE"
    exit 1
fi

# 备份配置文件
echo "💾 备份配置文件..."
cp "$CONFIG_FILE" "$CONFIG_FILE.bak.$(date +%s)"

# 更新配置（添加技能路径）
echo "⚙️ 更新配置文件..."
# 这里需要手动编辑或使用jq命令
# 如果已安装了jq工具，可以自动更新
if command -v jq &> /dev/null; then
    echo "🔧 使用jq自动更新配置..."
    jq '.skills.paths += ["/home/dev/.openclaw/workspace/skills/intelligent-search"] | .skills.enabled = true' "$CONFIG_FILE" > "$CONFIG_FILE.tmp" && mv "$CONFIG_FILE.tmp" "$CONFIG_FILE"
else
    echo "⚠️ 需要手动更新配置文件"
    echo "请在 $CONFIG_FILE 中添加以下配置："
    echo '{
        "enabled": true,
        "paths": [
            "/home/dev/.openclaw/workspace/skills/intelligent-search"
        ]
    }'
fi

# 创建测试脚本
echo "🧪 创建测试脚本..."
cat > "$SKILL_DIR/test.sh" << 'EOF'
#!/bin/bash
echo "🧪 测试智能搜索技能..."

# 测试搜索功能
node "$HOME/.openclaw/workspace/skills/intelligent-search/index-v3.js" search "OpenClaw测试"

# 测试任务功能
node "$HOME/.openclaw/workspace/skills/intelligent-search/index-v3.js" task "测试安装Docker"

echo "✅ 测试完成"
EOF

chmod +x "$SKILL_DIR/test.sh"

# 完成提示
echo ""
echo "✅ 部署完成！"
echo ""
echo "📋 使用方法："
echo "1. 在Telegram中直接说: 搜索 <内容>"
echo "2. 或者使用命令: $SKILL_DIR/search-v3.sh search <内容>"
echo "3. 测试功能: $SKILL_DIR/test.sh"
echo ""
echo "🔄 重启OpenClaw以使配置生效:"
echo "systemctl --user restart openclaw-gateway.service"
echo ""
echo "💡 提示: 如果jq命令失败，请手动编辑配置文件"
EOF

chmod +x "$SKILL_DIR/deploy.sh"