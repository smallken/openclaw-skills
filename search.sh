#!/bin/bash

# 智能搜索技能包装脚本

QUERY="$1"

if [ -z "$QUERY" ]; then
    echo "使用方法: $0 \"搜索内容\""
    exit 1
fi

# 调用智能搜索技能
node /home/dev/.openclaw/workspace/skills/intelligent-search/index.js "$QUERY"