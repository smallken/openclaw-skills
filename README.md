# 智能搜索技能

## 功能描述
智能搜索技能，根据搜索内容自动选择最佳搜索策略：
1. 优先使用智谱Web Search MCP（成本低）
2. 检测到付费墙或特殊网站时，使用jina.ai抓取
3. 对于普通内容，使用默认搜索（Brave）

## 配置要求
- 已安装并配置智谱Web Search MCP
- 默认搜索工具配置为Brave或其他支持的工具

## 使用方法
在OpenClaw中直接发送搜索请求即可，例如：
- "搜索今天的北京天气"
- "帮我查找关于AI的最新资讯"
- "搜索OpenClaw的使用教程"

## 技能逻辑

```javascript
// 伪代码示例
function intelligentSearch(query) {
    // 1. 先使用智谱搜索
    const zhipuResults = await mcpCall('zhipu-web-search', 'search', {
        search_query: query,
        search_engine: "search_pro",
        count: 10
    });
    
    // 2. 分析搜索结果
    const needsJina = analyzeResults(zhipuResults);
    
    if (needsJina) {
        // 3. 对关键URL使用jina.ai抓取
        const enhancedResults = await Promise.all(
            zhipuResults.map(async (result) => {
                if (shouldUseJina(result.link)) {
                    const content = await jinaFetch(result.link);
                    return {
                        ...result,
                        fullContent: content,
                        source: 'zhipu+jina'
                    };
                }
                return result;
            })
        );
        return enhancedResults;
    }
    
    return zhipuResults;
}

// 判断是否需要jina.ai
function analyzeResults(results) {
    const paywallDomains = ['medium.com', 'nytimes.com', 'wsj.com', 'theinformation.com'];
    const specialPlatforms = ['twitter.com', 'x.com'];
    
    return results.some(result => 
        paywallDomains.some(domain => result.link.includes(domain)) ||
        specialPlatforms.some(platform => result.link.includes(platform))
    );
}

// jina.ai抓取
async function jinaFetch(url) {
    const response = await fetch(`https://r.jina.ai/${url}`);
    return await response.text();
}
```

## 智能判断规则

### 需要使用jina.ai的情况
1. **付费墙网站**：Medium、NY Times、WSJ等
2. **社交平台**：Twitter/X上的内容
3. **内容不完整**：搜索结果摘要显示"..."需要查看更多"
4. **视频平台**：YouTube、Bilibili等（需要抓取字幕或描述）
5. **文档网站**：需要登录才能查看完整内容的网站

### 优先使用智谱的情况
1. **普通新闻搜索**
2. **技术文档查询**
3. **中文内容搜索**
4. **实时性要求不高的查询**

## 成本控制
- 智谱搜索：基础版0.01元/次，高级版0.03元/次
- jina.ai：免费
- 建议设置使用量统计和提醒