#!/usr/bin/env node

/**
 * 改进的智能搜索技能
 * 分层策略：智谱搜索 + 智能预览 + 用户选择
 */

const https = require('https');

class ImprovedIntelligentSearch {
    constructor() {
        this.zhipuApiKey = process.env.ZHIPU_API_KEY || 'df28f0721cb446de932329560efcf13a.NP2bUhACztpoODWh';
        this.userAgent = 'OpenClaw-Intelligent-Search/2.0';
        this.maxPreviews = 3;
        this.previewLength = 500;
        this.session = new Map(); // 存储搜索会话
    }

    /**
     * 主搜索函数 - 改进版
     */
    async search(query, sessionId = 'default') {
        console.log(`[智能搜索] 开始搜索: ${query}`);
        
        try {
            // 1. 使用智谱搜索获取链接列表
            const searchResults = await this.searchWithZhipu(query);
            
            // 2. 对前N个结果进行预览
            const enhancedResults = await this.enhanceResults(searchResults, sessionId, query);
            
            // 3. 格式化输出
            const formattedOutput = this.formatEnhancedResults(enhancedResults, query, sessionId);
            
            console.log(`[智能搜索] 完成，找到 ${searchResults.length} 个结果，预览了 ${Math.min(this.maxPreviews, searchResults.length)} 个`);
            return formattedOutput;
            
        } catch (error) {
            console.error(`[智能搜索] 错误:`, error);
            throw error;
        }
    }

    /**
     * 处理用户选择（查看具体内容）
     */
    async fetchContent(sessionId, resultNumber) {
        console.log(`[智能搜索] 用户选择查看第 ${resultNumber} 个结果`);
        
        const session = this.session.get(sessionId);
        if (!session) {
            throw new Error('搜索会话不存在');
        }
        
        const result = session.results[resultNumber - 1];
        if (!result) {
            throw new Error(`第 ${resultNumber} 个结果不存在`);
        }
        
        // 使用jina.ai抓取完整内容
        const fullContent = await this.fetchWithJina(result.link);
        
        // 格式化完整内容
        const formattedContent = this.formatFullContent(result, fullContent, resultNumber);
        
        // 更新会话，记录已查看的内容
        session.viewed = session.viewed || [];
        session.viewed.push(resultNumber);
        
        return formattedContent;
    }

    /**
     * 使用智谱进行搜索
     */
    async searchWithZhipu(query) {
        console.log(`[智谱搜索] 查询: ${query}`);
        
        // 构建请求
        const requestData = {
            search_query: query,
            search_engine: "search_pro_sogou", // 使用搜狗，因为它返回完整链接
            count: 10
        };
        
        try {
            const response = await fetch('https://open.bigmodel.cn/api/paas/v4/web_search', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.zhipuApiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestData)
            });
            
            const data = await response.json();
            
            if (data.search_result) {
                console.log(`[智谱搜索] 成功，找到 ${data.search_result.length} 个结果`);
                return data.search_result;
            }
            
            return [];
            
        } catch (error) {
            console.error('[智谱搜索] API调用失败:', error);
            return [];
        }
    }

    /**
     * 增强搜索结果（添加预览）
     */
     async enhanceResults(results, sessionId, query) {
        const enhanced = [];
        const previewCount = Math.min(this.maxPreviews, results.length);
        
        console.log(`[智能搜索] 将为前 ${previewCount} 个结果生成预览`);
        
        for (let i = 0; i < results.length; i++) {
            const result = results[i];
            
            if (i < previewCount) {
                // 为前N个结果添加预览
                console.log(`[智能搜索] 正在预览第 ${i + 1} 个结果...`);
                try {
                    const preview = await this.fetchWithJina(result.link, this.previewLength);
                    enhanced.push({
                        ...result,
                        preview: preview,
                        hasPreview: true,
                        previewLength: preview.length,
                        index: i + 1
                    });
                } catch (error) {
                    console.warn(`[智能搜索] 第 ${i + 1} 个结果预览失败:`, error.message);
                    enhanced.push({
                        ...result,
                        preview: "预览获取失败",
                        hasPreview: false,
                        index: i + 1
                    });
                }
            } else {
                // 其余结果只返回基本信息
                enhanced.push({
                    ...result,
                    hasPreview: false,
                    index: i + 1
                });
            }
        }
        
        // 保存到会话
        this.session.set(sessionId, {
            query: query,
            results: enhanced,
            timestamp: Date.now()
        });
        
        console.log(`[智能搜索] 会话已保存，ID: ${sessionId}，结果数量: ${enhanced.length}`);
        
        return enhanced;
    }

    /**
     * 使用jina.ai抓取内容
     */
    async fetchWithJina(url, maxLength = null) {
        console.log(`[jina.ai] 抓取: ${url}`);
        
        try {
            const response = await fetch(`https://r.jina.ai/http://${url}`, {
                headers: {
                    'User-Agent': this.userAgent
                },
                timeout: 10000
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            let content = await response.text();
            
            // 限制长度
            if (maxLength && content.length > maxLength) {
                content = content.substring(0, maxLength) + '...';
            }
            
            console.log(`[jina.ai] 成功，内容长度: ${content.length}`);
            return content;
            
        } catch (error) {
            console.error(`[jina.ai] 抓取失败:`, error.message);
            throw error;
        }
    }

    /**
     * 格式化增强后的搜索结果
     */
    formatEnhancedResults(results, query, sessionId) {
        let output = `🔍 **搜索结果：${query}**\n\n`;
        
        output += `找到 ${results.length} 个相关结果，已预览前 ${Math.min(this.maxPreviews, results.length)} 个：\n\n`;
        
        for (const result of results) {
            output += `**${result.index}. ${result.title || '无标题'}**\n`;
            
            if (result.publish_date) {
                output += `📅 发布时间：${result.publish_date}\n`;
            }
            
            output += `🔗 链接：${result.link || ''}\n`;
            
            if (result.hasPreview && result.preview) {
                output += `👁️ 预览：${result.preview.substring(0, 200)}${result.preview.length > 200 ? '...' : ''}\n`;
            }
            
            output += `💡 操作：回复 **"${result.index}"** 查看完整内容\n\n`;
        }
        
        output += "---\n";
        output += `💰 **成本统计**：智谱搜索 ¥0.01，jina.ai预览 ${results.filter(r => r.hasPreview).length} 次（免费）\n`;
        output += `🆔 会话ID：${sessionId}\n`;
        output += `💡 提示：回复数字查看对应结果的完整内容，或说"查看全部"获取所有链接`;
        
        return output;
    }

    /**
     * 格式化完整内容
     */
    formatFullContent(result, fullContent, resultNumber) {
        let output = `📖 **完整内容：${result.title}**\n\n`;
        
        output += `🔗 原始链接：${result.link}\n`;
        
        if (result.publish_date) {
            output += `📅 发布时间：${result.publish_date}\n`;
        }
        
        if (result.media) {
            output += `📰 来源：${result.media}\n`;
        }
        
        output += `---\n\n`;
        output += `**内容：**\n\n${fullContent}\n\n`;
        output += `---\n\n`;
        output += `💰 本次抓取使用 jina.ai（免费）\n`;
        output += `📚 内容长度：${fullContent.length} 字符\n`;
        output += `💡 回到搜索结果继续浏览其他内容`;
        
        return output;
    }

    /**
     * 获取会话信息
     */
    getSession(sessionId) {
        return this.session.get(sessionId);
    }

    /**
     * 清理过期会话
     */
    cleanupSessions() {
        const now = Date.now();
        const maxAge = 30 * 60 * 1000; // 30分钟
        
        for (const [id, session] of this.session) {
            if (now - session.timestamp > maxAge) {
                this.session.delete(id);
            }
        }
    }
}

// 主函数
async function main() {
    const command = process.argv[2];
    const query = process.argv[3];
    const sessionId = process.argv[4] || `session_${Date.now()}`;
    
    const searcher = new ImprovedIntelligentSearch();
    
    try {
        if (command === 'search' && query) {
            const results = await searcher.search(query, sessionId);
            console.log('\n=== 搜索结果 ===\n');
            console.log(results);
        } else if (command === 'fetch' && query) {
            // 格式: fetch <session_id> <result_number>
            const [sid, number] = query.split(' ');
            const content = await searcher.fetchContent(sid, parseInt(number));
            console.log('\n=== 完整内容 ===\n');
            console.log(content);
        } else if (command === 'session' && query) {
            const session = searcher.getSession(query);
            console.log('\n=== 会话信息 ===\n');
            console.log(JSON.stringify(session, null, 2));
        } else {
            console.log(`
使用方法:
1. 搜索: node index.js search "搜索内容" [会话ID]
2. 查看内容: node index.js fetch "会话ID 结果编号"
3. 查看会话: node index.js session "会话ID"

示例:
- node index.js search "OpenClaw教程"
- node index.js fetch "session_123456 1"
            `);
        }
    } catch (error) {
        console.error('操作失败:', error);
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = ImprovedIntelligentSearch;