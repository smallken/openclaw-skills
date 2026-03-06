#!/usr/bin/env node

/**
 * 终极智能搜索技能
 * 自动选择最佳搜索引擎和抓取策略
 */

const https = require('https');

class UltimateIntelligentSearch {
    constructor() {
        this.zhipuApiKey = process.env.ZHIPU_API_KEY || 'df28f0721cb446de932329560efcf13a.NP2bUhACztpoODWh';
        this.userAgent = 'OpenClaw-Intelligent-Search/3.0';
        this.maxPreviews = 3;
        this.previewLength = 500;
        this.session = new Map();
        
        // 检测服务器位置
        this.serverLocation = this.detectServerLocation();
    }

    /**
     * 检测服务器位置
     */
    detectServerLocation() {
        // 简单检测：通过IP或时区
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const isHK = timezone === 'Asia/Hong_Kong';
        
        console.log(`[系统] 检测到时区: ${timezone}, 香港: ${isHK}`);
        
        return {
            timezone,
            isHK,
            recommendedEngines: isHK ? ['search_std'] : ['search_std', 'search_pro_sogou']
        };
    }

    /**
     * 主搜索函数 - 终极版
     */
    async search(query, sessionId = 'default') {
        console.log(`[终极智能搜索] 开始搜索: ${query}`);
        console.log(`[系统] 服务器位置: ${this.serverLocation.timezone}`);
        
        try {
            // 1. 根据用户意图判断
            const intent = this.analyzeIntent(query);
            console.log(`[系统] 检测到用户意图: ${intent.type}`);
            
            // 2. 选择最佳搜索策略
            const strategy = this.selectSearchStrategy(intent, query);
            console.log(`[系统] 选择策略: ${strategy.name}`);
            
            // 3. 执行搜索
            const searchResults = await this.executeSearch(strategy, query);
            
            // 4. 增强结果（预览）
            const enhancedResults = await this.enhanceResults(searchResults, sessionId, strategy);
            
            // 5. 格式化输出
            const formattedOutput = this.formatResults(enhancedResults, query, sessionId, strategy);
            
            console.log(`[终极智能搜索] 完成`);
            return formattedOutput;
            
        } catch (error) {
            console.error(`[终极智能搜索] 错误:`, error);
            throw error;
        }
    }

    /**
     * 分析用户意图
     */
    analyzeIntent(query) {
        // 判断是直接搜索还是需要完成任务
        const taskPatterns = [
            '帮我', '请', '能否', '可以', '怎么', '如何',
            '安装', '部署', '配置', '解决', '修复'
        ];
        
        const isTask = taskPatterns.some(pattern => query.includes(pattern));
        
        return {
            type: isTask ? 'TASK' : 'SEARCH',
            needsAction: isTask,
            confidence: isTask ? 0.9 : 0.7
        };
    }

    /**
     * 选择搜索策略
     */
    selectSearchStrategy(intent, query) {
        const { isHK, recommendedEngines } = this.serverLocation;
        
        // 香港服务器：只使用智谱基础版（避免搜狗限制）
        if (isHK) {
            return {
                name: '智谱基础版（香港优化）',
                engine: 'search_std',
                useJina: true,
                reason: '香港服务器限制，使用智谱基础版避免搜狗限制'
            };
        }
        
        // 其他服务器：根据意图选择
        if (intent.type === 'TASK') {
            return {
                name: '多引擎组合',
                engines: ['search_std', 'search_pro_sogou'],
                useJina: true,
                reason: '任务型查询，使用多引擎确保结果全面'
            };
        }
        
        // 普通搜索：优先智谱，必要时使用搜狗
        return {
            name: '智谱+搜狗组合',
            engines: recommendedEngines,
            useJina: true,
            reason: '平衡成本和结果质量'
        };
    }

    /**
     * 执行搜索
     */
    async executeSearch(strategy, query) {
        const allResults = [];
        
        if (strategy.engines) {
            // 多引擎并行搜索
            const promises = strategy.engines.map(engine => 
                this.searchWithZhipu(query, engine)
            );
            
            const results = await Promise.allSettled(promises);
            
            // 合并结果，去重
            const seenLinks = new Set();
            
            results.forEach(result => {
                if (result.status === 'fulfilled' && result.value) {
                    result.value.forEach(item => {
                        if (item.link && !seenLinks.has(item.link)) {
                            seenLinks.add(item.link);
                            allResults.push({
                                ...item,
                                source: engine
                            });
                        }
                    });
                }
            });
        } else {
            // 单引擎搜索
            const results = await this.searchWithZhipu(query, strategy.engine);
            allResults.push(...results.map(item => ({
                ...item,
                source: strategy.engine
            })));
        }
        
        console.log(`[搜索] 获取到 ${allResults.length} 个结果`);
        return allResults;
    }

    /**
     * 使用智谱进行搜索
     */
    async searchWithZhipu(engine, query) {
        console.log(`[智谱搜索] 引擎: ${engine}, 查询: ${query}`);
        
        try {
            const requestData = {
                search_query: query,
                search_engine: engine,
                count: 10
            };
            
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
                console.log(`[智谱搜索] ${engine} 成功，找到 ${data.search_result.length} 个结果`);
                return data.search_result;
            }
            
            return [];
            
        } catch (error) {
            console.error(`[智谱搜索] ${engine} 失败:`, error.message);
            return [];
        }
    }

    /**
     * 增强搜索结果（添加预览）
     */
    async enhanceResults(results, sessionId, strategy, query) {
        const enhanced = [];
        const previewCount = Math.min(this.maxPreviews, results.length);
        
        console.log(`[智能搜索] 将为前 ${previewCount} 个结果生成预览（策略: ${strategy.name}）`);
        
        for (let i = 0; i < results.length; i++) {
            const result = results[i];
            
            if (i < previewCount) {
                // 为前N个结果添加预览
                if (result.link) {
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
                    enhanced.push({
                        ...result,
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
            strategy: strategy.name,
            serverLocation: this.serverLocation,
            timestamp: Date.now()
        });
        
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
     * 格式化搜索结果
     */
    formatResults(results, query, sessionId, strategy) {
        let output = `🔍 **智能搜索：${query}**\n\n`;
        
        // 添加策略信息
        output += `📊 **搜索策略**: ${strategy.name}\n`;
        output += `📍 **服务器位置**: ${this.serverLocation.timezone}\n`;
        output += `💡 **策略说明**: ${strategy.reason}\n\n`;
        
        output += `找到 ${results.length} 个相关结果，已预览前 ${Math.min(this.maxPreviews, results.length)} 个：\n\n`;
        
        for (const result of results) {
            output += `**${result.index}. ${result.title || '无标题'}**\n`;
            
            if (result.publish_date) {
                output += `📅 发布时间：${result.publish_date}\n`;
            }
            
            if (result.link) {
                output += `🔗 链接：${result.link}\n`;
            }
            
            if (result.source) {
                output += `🔍 来源：${result.source}\n`;
            }
            
            if (result.hasPreview && result.preview) {
                output += `👁️ 预览：${result.preview.substring(0, 200)}${result.preview.length > 200 ? '...' : ''}\n`;
            }
            
            output += `💡 操作：回复 **"${result.index}"** 查看完整内容\n\n`;
        }
        
        output += "---\n";
        
        // 成本统计
        const previewCount = results.filter(r => r.hasPreview).length;
        output += `💰 **成本统计**: 智谱搜索 ¥${strategy.engines ? strategy.engines.length * 0.01 : '0.01'}，jina.ai预览 ${previewCount} 次（免费）\n`;
        output += `🆔 会话ID: ${sessionId}\n`;
        output += `💡 提示:\n`;
        output += `  • 回复数字查看对应结果的完整内容\n`;
        output += `  • 回复"全部链接"获取所有搜索结果\n`;
        output += `  • 回复"任务 <需求>"让AI帮你完成任务\n\n`;
        
        // 服务器特别说明
        if (this.serverLocation.isHK) {
            output += `⚠️ **香港服务器优化**: 已自动调整搜索策略避免地域限制\n`;
        }
        
        return output;
    }

    /**
     * 处理用户任务请求
     */
    async handleTask(task, sessionId) {
        console.log(`[任务处理] 收到任务: ${task}`);
        
        // 分析任务类型
        const taskType = this.analyzeTaskType(task);
        
        switch (taskType) {
            case 'SEARCH':
                return this.search(task, sessionId);
                
            case 'INSTALL':
                return await this.handleInstallTask(task);
                
            case 'CONFIGURE':
                return await this.handleConfigureTask(task);
                
            default:
                return await this.search(task, sessionId);
        }
    }

    /**
     * 分析任务类型
     */
    analyzeTaskType(task) {
        if (task.includes('安装') || task.includes('部署')) return 'INSTALL';
        if (task.includes('配置') || task.includes('设置')) return 'CONFIGURE';
        return 'SEARCH';
    }

    /**
     * 处理安装任务
     */
    async handleInstallTask(task) {
        let output = `🔧 **任务分析**: 安装/部署任务\n\n`;
        output += `📝 **任务内容**: ${task}\n\n`;
        output += `💡 **建议步骤**:\n`;
        output += `1. 确认具体要安装的软件\n`;
        output += `2. 提供服务器环境信息（OS、权限等）\n`;
        output += `3. 需要我帮你执行安装命令吗？\n\n`;
        output += `回复"确认安装"开始执行`;
        
        return output;
    }

    /**
     * 处理配置任务
     */
    async handleConfigureTask(task) {
        let output = `⚙️ **任务分析**: 配置任务\n\n`;
        output += `📝 **任务内容**: ${task}\n\n`;
        output += `💡 **需要确认的信息**:\n`;
        output += `1. 具体要配置什么\n`;
        output += `2. 配置参数\n`;
        output += `3. 目标配置文件\n\n`;
        output += `请提供更多细节，或回复"配置帮助"获取配置指南`;
        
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
    const argument = process.argv[3];
    const sessionId = process.argv[4] || `session_${Date.now()}`;
    
    const searcher = new UltimateIntelligentSearch();
    
    try {
        if (command === 'search' && argument) {
            const results = await searcher.search(argument, sessionId);
            console.log('\n=== 搜索结果 ===\n');
            console.log(results);
        } else if (command === 'fetch' && argument) {
            const [sid, number] = argument.split(' ');
            const content = await searcher.fetchContent(sid, parseInt(number));
            console.log('\n=== 完整内容 ===\n');
            console.log(content);
        } else if (command === 'task' && argument) {
            const result = await searcher.handleTask(argument, sessionId);
            console.log('\n=== 任务处理 ===\n');
            console.log(result);
        } else if (command === 'session' && argument) {
            const session = searcher.getSession(argument);
            console.log('\n=== 会话信息 ===\n');
            console.log(JSON.stringify(session, null, 2));
        } else {
            console.log(`
终极智能搜索 v3.0

使用方法:
1. 搜索: node index-v3.js search "搜索内容" [会话ID]
2. 查看内容: node index-v3.js fetch "会话ID 结果编号"
3. 任务处理: node index-v3.js task "任务描述" [会话ID]
4. 查看会话: node index-v3.js session "会话ID"

新增功能:
- 智能检测服务器位置，自动优化搜索策略
- 区分搜索意图（搜索/任务）
- 多引擎并行搜索
- 任务型查询智能路由

示例:
- node index-v3.js search "OpenClaw教程"
- node index-v3.js task "帮我安装Docker"
- node index-v3.js fetch "session_123 1"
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

module.exports = UltimateIntelligentSearch;