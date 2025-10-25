'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import parseLLMJson from '@/utils/jsonParser'
import { Copy, RotateCcw, RefreshCw } from 'lucide-react'

interface PoemResponse {
  poem: string
  style: string
  theme: string
  line_count: number
  metadata: {
    style_used: string
    themes_identified: string[]
    creative_quality_score: number
    generation_time: string
  }
}

interface FormData {
  theme: string
  style: string
}

export default function PoemGenerator() {
  const [formData, setFormData] = useState<FormData>({ theme: '', style: 'free verse' })
  const [poem, setPoem] = useState<PoemResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  const poemStyles = [
    'haiku',
    'sonnet',
    'free verse',
    'limerick',
    'acrostic',
    'ballad',
    'blank verse',
    'villanelle'
  ]

  async function generatePoem() {
    setError('')

    if (!formData.theme.trim()) {
      setError('Please enter a theme or topic')
      return
    }

    setLoading(true)

    try {
      const message = `Generate a ${formData.style} poem about "${formData.theme}". The poem should be original, creative, and properly formatted with line breaks. Return the response as JSON with fields: poem (the complete poem text), style (the requested style), theme (the theme), line_count (number of lines), and metadata object containing style_used, themes_identified (array), creative_quality_score (0-1), and generation_time.`

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          agent_id: '68fd0fb771c6b27d6c8eb7af',
          user_id: `user-${Date.now()}`,
          session_id: `session-${Date.now()}`
        })
      })

      if (!response.ok) {
        throw new Error('Failed to generate poem')
      }

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'Generation failed')
      }

      const poemData = parseLLMJson(result.response, null)

      if (!poemData || !poemData.poem) {
        throw new Error('Invalid poem response format')
      }

      setPoem(poemData as PoemResponse)

      // Scroll to poem after generation
      setTimeout(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }, 100)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  function handleFormChange(field: keyof FormData, value: string) {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  function copyToClipboard() {
    if (poem) {
      navigator.clipboard.writeText(poem.poem)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  function clearForm() {
    setFormData({ theme: '', style: 'free verse' })
    setPoem(null)
    setError('')
  }

  function regenerate() {
    generatePoem()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 py-12 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-12 text-center">
        <h1 className="text-4xl sm:text-5xl font-bold text-white mb-2 tracking-tight">
          Poem Generator
        </h1>
        <p className="text-slate-400 text-lg">
          Create original poems in your favorite style
        </p>
      </div>

      {/* Main Content */}
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Input Card */}
        <Card className="bg-slate-800 border-slate-700 shadow-xl">
          <CardHeader className="pb-4">
            <CardTitle className="text-white text-xl">Create Your Poem</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Theme Input */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-300">
                Theme or Topic
              </label>
              <Input
                placeholder="e.g., nature, love, winter, solitude..."
                value={formData.theme}
                onChange={e => handleFormChange('theme', e.target.value)}
                onKeyPress={e => e.key === 'Enter' && !loading && generatePoem()}
                disabled={loading}
                className="bg-slate-700 border-slate-600 text-white placeholder-slate-500"
              />
            </div>

            {/* Style Select */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-300">
                Poem Style
              </label>
              <Select value={formData.style} onValueChange={value => handleFormChange('style', value)}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  {poemStyles.map(style => (
                    <SelectItem key={style} value={style} className="text-white">
                      {style.charAt(0).toUpperCase() + style.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3 rounded-lg bg-red-900/30 border border-red-700 text-red-200 text-sm">
                {error}
              </div>
            )}

            {/* Generate Button */}
            <Button
              onClick={generatePoem}
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 h-10"
            >
              {loading ? 'Generating...' : 'Generate Poem'}
            </Button>
          </CardContent>
        </Card>

        {/* Poem Display Card */}
        {poem && (
          <Card ref={scrollRef} className="bg-slate-800 border-slate-700 shadow-xl">
            <CardHeader className="pb-4">
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-white text-xl mb-2">{poem.theme}</CardTitle>
                  <div className="flex gap-4 text-xs text-slate-400">
                    <span>Style: {poem.metadata.style_used}</span>
                    <span>Lines: {poem.line_count}</span>
                    <span>Quality: {(poem.metadata.creative_quality_score * 100).toFixed(0)}%</span>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Poem Text */}
              <div className="bg-slate-900 rounded-lg p-6 border border-slate-700">
                <p className="text-slate-100 whitespace-pre-wrap leading-relaxed font-serif text-base">
                  {poem.poem}
                </p>
              </div>

              {/* Themes */}
              {poem.metadata.themes_identified && poem.metadata.themes_identified.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-slate-300 mb-2">Identified Themes:</p>
                  <div className="flex flex-wrap gap-2">
                    {poem.metadata.themes_identified.map((theme, idx) => (
                      <span key={idx} className="inline-block bg-slate-700 text-slate-200 px-3 py-1 rounded-full text-xs">
                        {theme}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Generation Time */}
              <p className="text-xs text-slate-500">
                Generated in {poem.metadata.generation_time}
              </p>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <Button
                  onClick={copyToClipboard}
                  variant="outline"
                  className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
                >
                  <Copy className="w-4 h-4 mr-2" />
                  {copied ? 'Copied!' : 'Copy'}
                </Button>
                <Button
                  onClick={regenerate}
                  disabled={loading}
                  variant="outline"
                  className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Regenerate
                </Button>
                <Button
                  onClick={clearForm}
                  variant="outline"
                  className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Clear
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
