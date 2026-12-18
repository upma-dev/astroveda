import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Search, Sun } from 'lucide-react'

const QUESTIONS = ['When will I get married?', 'How is my career this year?', 'When will my money problem end?', 'Which gemstone suits me?', 'How is my current Dasha?']

/** A search box whose sample question keeps changing; tapping it opens the AI chat with that question ready to send. */
export default function AiSearchBar({ questions, image }) {
  const navigate = useNavigate()
  const own = String(questions || '').split('\n').map((q) => q.trim()).filter(Boolean)
  const list = own.length ? own : QUESTIONS
  const [i, setI] = useState(0)
  useEffect(() => { const t = setInterval(() => setI((n) => n + 1), 2800); return () => clearInterval(t) }, [])
  const question = list[i % list.length]
  return (
    <button onClick={() => navigate(`/user/astrology/ai?ask=${encodeURIComponent(question)}`)} aria-label="Ask the AI Astrologer" className="mt-3 flex w-full items-center gap-3 rounded-full bg-white p-2 pr-3 text-left shadow-md ring-1 ring-amber-300">
      {image
        ? <img src={image} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
        : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-orange-500 text-white"><Sun className="h-5 w-5" /></span>}
      <span className="relative h-5 min-w-0 flex-1 overflow-hidden">
        <AnimatePresence initial={false}>
          <motion.span key={question} initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -18, opacity: 0 }} className="absolute inset-0 truncate text-[13px] leading-5 text-slate-500">{question}</motion.span>
        </AnimatePresence>
      </span>
      <Search className="h-4.5 w-4.5 shrink-0 text-amber-600" />
    </button>
  )
}
