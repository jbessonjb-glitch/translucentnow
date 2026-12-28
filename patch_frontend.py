import re
with open('frontend/app/page.tsx', 'r') as f:
    content = f.read()

content = content.replace('Paste article text here to check for bias...', 'Paste article text OR a URL (e.g., https://npr.org/...) here...')

pattern = r'const handleAnalyze = async \(\) => \{.*?\n  \};'
replacement = """const handleAnalyze = async () => {
    if (!token) { toast.error("Please log in to use the Bias Analyzer"); setOpen(true); return; }
    if (text.trim().length < 10) { toast.error("Please enter at least 10 characters or a valid URL."); return; }
    setIsAnalyzing(true); setResult(null);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const isUrl = text.trim().startsWith("http://") || text.trim().startsWith("https://");
      const endpoint = isUrl ? "/api/analyze/url" : "/api/analyze/text";
      const body = isUrl ? { url: text } : { text, use_llm: false, scenario_type: "general" };
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` }, body: JSON.stringify(body),
      });
      if (!response.ok) { const err = await response.json(); throw new Error(err.detail || "Analysis failed."); }
      setResult(await response.json());
      toast.success(isUrl ? "Article analyzed!" : "Text analyzed!");
    } catch (error: any) { toast.error(error.message); } finally { setIsAnalyzing(false); }
  };"""

new_content = re.sub(pattern, replacement, content, flags=re.DOTALL)
if new_content != content:
    content = new_content
    print('✅ Frontend patched for URL detection')
else:
    print('⚠️ Frontend patch skipped (function signature changed), but backend is ready.')

with open('frontend/app/page.tsx', 'w') as f:
    f.write(content)
