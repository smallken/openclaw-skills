#!/bin/bash

# 改进的智能搜索技能包装脚本

COMMAND="$1"
ARGUMENT="$2"
SESSION_ID="$3"

# 生成会话ID（如果未提供）
if [ -z "$SESSION_ID" ]; then
    SESSION_ID="session_$(date +%s)"
fi

case $COMMAND in
    "search")
        if [ -z "$ARGUMENT" ]; then
            echo "使用方法: $0 search \"搜索内容\" [会话ID]"
            exit 1
        fi
        echo "开始智能搜索: $ARGUMENT"
        node /home/dev/.openclaw/workspace/skills/intelligent-search/index-v2.js search "$ARGUMENT" "$SESSION_ID"
        ;;
    "fetch")
        if [ -z "$ARGUMENT" ]; then
            echo "使用方法: $0 fetch \"会话ID 结果编号\""
            exit 1
        fi
        echo "获取完整内容..."
        node /home/dev/.openclaw/workspace/skills/intelligent-search/index-v2.js fetch "$ARGUMENT"
        ;;
    "session")
        if [ -z "$ARGUMENT" ]; then
            echo "使用方法: $0 session \"会话ID\""
            exit 1
        fi
        node /home/dev/.openclaw/workspace/skills/intelligent-search/index-v2.js session "$ARGUMENT"
        ;;
    *)
        echo "未知命令: $COMMAND"
        echo "可用命令: search, fetch, session"
        exit 1
        ;;
esac