#!/bin/bash

# 终极智能搜索技能包装脚本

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
        echo "开始终极智能搜索: $ARGUMENT"
        node /home/dev/.openclaw/workspace/skills/intelligent-search/index-v3.js search "$ARGUMENT" "$SESSION_ID"
        ;;
    "fetch")
        if [ -z "$ARGUMENT" ]; then
            echo "使用方法: $0 fetch \"会话ID 结果编号\""
            exit 1
        fi
        echo "获取完整内容..."
        node /home/dev/.openclaw/workspace/skills/intelligent-search/index-v3.js fetch "$ARGUMENT"
        ;;
    "task")
        if [ -z "$ARGUMENT" ]; then
            echo "使用方法: $0 task \"任务描述\" [会话ID]"
            exit 1
        fi
        echo "处理任务请求..."
        node /home/dev/.openclaw/workspace/skills/intelligent-search/index-v3.js task "$ARGUMENT" "$SESSION_ID"
        ;;
    "session")
        if [ -z "$ARGUMENT" ]; then
            echo "使用方法: $0 session \"会话ID\""
            exit 1
        fi
        node /home/dev/.openclaw/workspace/skills/intelligent-search/index-v3.js session "$ARGUMENT"
        ;;
    *)
        echo "未知命令: $COMMAND"
        echo "可用命令: search, fetch, task, session"
        exit 1
        ;;
esac