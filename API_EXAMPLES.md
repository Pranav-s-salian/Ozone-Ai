# Misinformation Detection API - Usage Examples

## Starting the Server

```bash
# Install dependencies
uv sync

# Run the server
uv run uvicorn server:app --reload --host 0.0.0.0 --port 8000
```

Server will be available at: `http://localhost:8000`

## API Endpoints

### 1. Health Check
```bash
curl http://localhost:8000/health
```

### 2. Basic Analysis (Raw Data)
Returns the complete analysis with all technical details.

```bash
curl -X POST http://localhost:8000/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "input": "Your text or URL here",
    "store_in_neo4j": true
  }'
```

**Example with URL:**
```bash
curl -X POST http://localhost:8000/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "input": "https://example.com/news-article"
  }'
```

**Example with Text:**
```bash
curl -X POST http://localhost:8000/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "input": "Breaking: Scientists discover new planet. The planet is twice the size of Earth and located in a nearby galaxy."
  }'
```

### 3. Analysis with Detailed Report (Recommended)
Returns both raw analysis AND a detailed human-readable report.

```bash
curl -X POST http://localhost:8000/analyze/report \
  -H "Content-Type: application/json" \
  -d '{
    "input": "Your text or URL here",
    "store_in_neo4j": true
  }'
```

**Response Structure:**
```json
{
  "analysis": {
    "meta": { ... },
    "final_verdict": { ... },
    "content_analysis": { ... },
    "media_analysis": { ... },
    "search_logs": [ ... ]
  },
  "report": {
    "meta": { ... },
    "executive_summary": "...",
    "verdict_details": { ... },
    "claims_analysis": {
      "total_claims": 5,
      "verified": 2,
      "debunked": 3,
      "detailed_findings": [ ... ]
    },
    "source_evaluation": { ... },
    "bias_analysis": { ... },
    "media_analysis": { ... },
    "risk_factors": [ ... ],
    "recommendations": [ ... ],
    "detailed_narrative": "...",
    "methodology": "..."
  }
}
```

### 4. WebSocket Real-Time Analysis
For real-time streaming of analysis progress with logs.

**JavaScript Example:**
```javascript
const ws = new WebSocket('ws://localhost:8000/ws/analyze');

ws.onopen = () => {
  // Send analysis request
  ws.send(JSON.stringify({
    input: "Your text or URL here",
    store_in_neo4j: true
  }));
};

ws.onmessage = (event) => {
  const log = JSON.parse(event.data);
  
  console.log(`[${log.type}] ${log.message}`);
  
  switch(log.type) {
    case 'info':
      // General progress info
      console.log('Info:', log.message);
      break;
      
    case 'step':
      // Step progress (1/6, 2/6, etc.)
      console.log(`Step ${log.data.step}/${log.data.total}: ${log.data.name}`);
      break;
      
    case 'search':
      // Search operation
      console.log('Search:', log.data.query);
      console.log('Result:', log.data.result_preview);
      break;
      
    case 'claim':
      // Claim verification result
      console.log(`Claim ${log.data.id}: ${log.data.status}`);
      console.log(`Confidence: ${log.data.confidence}`);
      break;
      
    case 'result':
      // Final result (includes both analysis and report)
      console.log('Analysis complete!');
      console.log('Analysis:', log.data.result.analysis);
      console.log('Report:', log.data.result.report);
      break;
      
    case 'error':
      console.error('Error:', log.message);
      break;
  }
};
```

**Python Example:**
```python
import asyncio
import websockets
import json

async def analyze_with_websocket():
    uri = "ws://localhost:8000/ws/analyze"
    
    async with websockets.connect(uri) as websocket:
        # Send analysis request
        await websocket.send(json.dumps({
            "input": "Your text or URL here",
            "store_in_neo4j": True
        }))
        
        # Receive streaming logs
        async for message in websocket:
            log = json.loads(message)
            print(f"[{log['type']}] {log['message']}")
            
            if log['type'] == 'result':
                # Final result received
                analysis = log['data']['result']['analysis']
                report = log['data']['result']['report']
                print("\n=== ANALYSIS COMPLETE ===")
                print(f"Verdict: {analysis['final_verdict']['status']}")
                print(f"Score: {analysis['final_verdict']['overall_score']}/100")
                print(f"\nExecutive Summary: {report['executive_summary']}")
                break

asyncio.run(analyze_with_websocket())
```

## Response Fields

### Analysis Object
- `meta`: Scan metadata (ID, timestamp, duration)
- `final_verdict`: Overall verdict and score
- `content_analysis`: Claims, source reputation, bias
- `media_analysis`: Deepfake detection results
- `search_logs`: All search operations performed
- `search_summary`: Search statistics

### Report Object
- `executive_summary`: High-level summary (2-3 sentences)
- `verdict_details`: Detailed verdict with risk level
- `claims_analysis`: Breakdown of all claims with findings
- `source_evaluation`: Publisher credibility assessment
- `bias_analysis`: Political bias evaluation
- `media_analysis`: Media authenticity assessment
- `risk_factors`: Identified risk factors
- `recommendations`: Actionable recommendations
- `detailed_narrative`: Full narrative report
- `methodology`: Explanation of analysis methods

## Log Types (WebSocket)

| Type | Description |
|------|-------------|
| `info` | General information and progress updates |
| `step` | Step progress (1/6, 2/6, etc.) |
| `search` | Search operations with queries and results |
| `claim_start` | Claim verification started |
| `claim` | Claim verification completed |
| `source` | Source reputation analysis result |
| `bias` | Political bias analysis result |
| `media` | Media analysis result |
| `verdict` | Final verdict |
| `result` | Complete analysis result (final message) |
| `error` | Error message |

## Error Handling

All endpoints return standard HTTP error codes:
- `400`: Bad request (empty input, invalid URL)
- `500`: Internal server error

Error response format:
```json
{
  "detail": "Error message here"
}
```

## Tips

1. **Use `/analyze/report` for end users** - It provides both technical data and human-readable explanations
2. **Use `/analyze` for integrations** - When you only need the raw data
3. **Use WebSocket for UI** - When you want to show real-time progress to users
4. **URL vs Text** - The API auto-detects whether input is a URL or text content
5. **Neo4j Storage** - Set `store_in_neo4j: false` if you don't want to store results in the graph database
