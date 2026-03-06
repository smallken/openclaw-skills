#!/usr/bin/env node

/**
 * 智能搜索技能
 * 优先使用智谱搜索，必要时使用jina.ai
 */

const https = require('https');
const { exec } = require('child_process');

class IntelligentSearch {
    constructor() {
        this.zhipuApiKey = process.env.ZHIPU_API_KEY || 'df28f0721cb446de932329560efcf13a.NP2bUhACztpoODWh';
        this.userAgent = 'OpenClaw-Intelligent-Search/1.0';
    }

    /**
     * 主搜索函数
     */
    async search(query, options = {}) {
        console.log(`[智能搜索] 开始搜索: ${query}`);
        
        try {
            // 1. 优先使用智谱搜索
            const zhipuResults = await this.searchWithZhipu(query);
            
            // 2. 分析结果，判断是否需要增强
            const enhancedResults = await this.enhanceResultsIfNeeded(zhipuResults);
            
            // 3. 格式化输出
            const formattedResults = this.formatResults(enhancedResults);
            
            console.log(`[智能搜索] 完成，找到 ${enhancedResults.length} 条结果`);
            return formattedResults;
            
        } catch (error) {
            console.error(`[智能搜索] 错误:`, error);
            throw error;
        }
    }

    /**
     * 使用智谱进行搜索
     */
    async searchWithZhipu(query) {
        console.log(`[智谱搜索] 查询: ${query}`);
        
        // 通过MCP调用智谱搜索
        const mcpRequest = {
            jsonrpc: "2.0",
            id: Date.now().toString(),
            method: "tools/call",
            params: {
                name: "web_search",
                arguments: {
                    search_query: query,
                    search_engine: "search_pro",
                    count: 10
                }
            }
        };
        
        // 模拟MCP调用（实际中需要通过OpenClaw的MCP适配器）
        const results = await this.simulateMCP(mcpRequest);
        return results;
    }

    /**
     * 模拟MCP调用（简化版）
     */
    async simulateMCP(request) {
        // 这里应该通过OpenClaw的MCP系统调用
        // 为了演示，我们直接使用fetch模拟
        try {
            const response = await fetch('https://open.bigmodel.cn/api/paas/v4/web-search', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.zhipuApiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    search_query: request.params.arguments.search_query,
                    search_engine: request.params.arguments.search_engine,
                    count: request.params.arguments.count
                })
            });
            
            const data = await response.json();
            return data.search_result || [];
        } catch (error) {
            console.error('[智谱搜索] API调用失败:', error);
            return [];
        }
    }

    /**
     * 判断是否需要增强结果
     */
    async enhanceResultsIfNeeded(results) {
        // 付费墙域名
        const paywallDomains = ['medium.com', 'nytimes.com', 'wsj.com', 'theinformation.com'];
        // 社交平台
        const specialPlatforms = ['twitter.com', 'x.com'];
        
        const needsEnhancement = results.some(result => {
            return paywallDomains.some(domain => result.link?.includes(domain)) ||
                   specialPlatforms.some(platform => result.link?.includes(platform));
        });
        
        if (!needsEnhancement) {
            console.log('[智能搜索] 使用原始搜索结果');
            return results;
        }
        
        console.log('[智能搜索] 需要使用jina.ai增强');
        
        // 对需要增强的结果使用jina.ai
        const enhanced = await Promise.all(results.map(async (result) => {
            if (this.shouldUseJina(result.link)) {
                const fullContent = await this.fetchWithJina(result.link);
                return {
                    ...result,
                    fullContent: fullContent,
                    source: 'zhipu+jina',
                    enhanced: true
                };
            }
            return result;
        }));
        
        return enhanced;
    }

    /**
     * 判断是否应该使用jina.ai
     */
    shouldUseJina(url) {
        if (!url) return false;
        
        const paywallDomains = ['medium.com', 'nytimes.com', 'wsj.com', 'theinformation.com'];
        const specialPlatforms = ['twitter.com', 'x.com'];
        
        return paywallDomains.some(domain => url.includes(domain)) ||
               specialPlatforms.some(platform => url.includes(platform));
    }

    /**
     * 使用jina.ai抓取内容
     */
    async fetchWithJina(url) {
        console.log(`[jina.ai] 抓取: ${url}`);
        
        const maxRetries = 3;
        for (let i = 0; i < maxRetries; i++) {
            try {
                const response = await fetch(`https://r.jina.ai/http://${url}`, {
                    headers: {
                        'User-Agent': this.userAgent
                    },
                    timeout: 10000
                });
                
                if (response.ok) {
                    const content = await response.text();
                    console.log(`[jina.ai] 成功抓取，内容长度: ${content.length}`);
                    return content;
                }
            } catch (error) {
                console.error(`[jina.ai] 尝试 ${i + 1} 失败:`, error.message);
                if (i === maxRetries - 1) {
                    throw new Error(`jina.ai抓取失败: ${url}`);
                }
            }
        }
    }

    /**
     * 格式化搜索结果
     */
    formatResults(results) {
        return results.map((result, index) => {
            let source = '智谱';
            let enhanced = '';
            
            if (result.enhanced) {
                source = '智谱+jina';
                enhanced = ' [使用jina.ai增强]';
            }
            
            return {
                index: index + 1,
                title: result.title || '无标题',
                url: result.link || '',
                snippet: result.content || result.snippet || '',
                source: source,
                enhanced: enhanced,
                publishDate: result.publish_date || ''
            };
        });
    }
}

// 主函数
async function main() {
    const query = process.argv[2];
    
    if (!query) {
        console.log('使用方法: node intelligent-search.js "搜索内容"');
        process.exit(1);
    }
    
    const searcher = new IntelligentSearch();
    
    try {
        const results = await searcher.search(query);
        console.log('\n=== 搜索结果 ===');
        console.log(JSON.stringify(results, null, 2));
    } catch (error) {
        console.error('搜索失败:', error);
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = IntelligentSearch;