import Groq from 'groq-sdk'
import { NextRequest } from 'next/server'

const client = new Groq({
  apiKey: process.env.GROQ_API_KEY ?? '',
})

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json()

    const stream = await client.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      stream: true,
      max_tokens: 1024,
      messages: [
        {
          role: 'system',
          content: 'You are a helpful GenAI assistant for a real-time data pipeline dashboard. Answer concisely.',
        },
        ...messages,
      ],
    })

    const encoder = new TextEncoder()
    const readable = new ReadableStream({
      async start(controller) {
        for await (const chunk of stream) {
          const text = chunk.choices[0]?.delta?.content ?? ''
          if (text) controller.enqueue(encoder.encode(text))
        }
        controller.close()
      },
    })

    return new Response(readable, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })

  } catch (error: any) {
    console.log('GROQ ERROR:', error?.message)
    return new Response(
      JSON.stringify({ error: error?.message ?? 'Something went wrong' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}