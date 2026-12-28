import { useEffect, useRef, useState } from 'react'
import Modal from './Modal'
import { HELP_TOPICS, type HelpTopic } from './helpTopics'

function matches(topic: HelpTopic, search: string): boolean {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  const text = `${topic.question} ${topic.answer}`.toLowerCase()
  return words.every((word) => text.includes(word))
}

/** One group of questions, under its own heading, or nothing when the search hides them all. */
function TopicGroup({
  title,
  topics,
  onOpen,
  returnTo,
}: {
  title: string
  topics: HelpTopic[]
  onOpen: (topic: HelpTopic) => void
  /** The question just read, so going back puts the keyboard on it again. */
  returnTo: string | null
}) {
  if (topics.length === 0) return null
  return (
    <section className="help-group" aria-label={title}>
      <h3>{title}</h3>
      <ul className="help-questions">
        {topics.map((topic) => (
          <li key={topic.question}>
            <button
              type="button"
              className="help-question"
              onClick={() => onOpen(topic)}
              ref={(button) => {
                if (button && topic.question === returnTo) button.focus()
              }}
            >
              {topic.question}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** One answer with the window to itself, and a way back to the list (Asmii, 2026-11-19). */
function AnswerPage({ topic, onBack }: { topic: HelpTopic; onBack: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  // Put the keyboard (and a screen reader) on the new page's heading.
  useEffect(() => headingRef.current?.focus(), [])
  return (
    <article className="help-answer">
      <button type="button" className="link-button" onClick={onBack}>
        ← All help
      </button>
      <h3 ref={headingRef} tabIndex={-1}>
        {topic.question}
      </h3>
      <p>{topic.answer}</p>
    </article>
  )
}

/**
 * Searchable help in its own window over the page: "Something's not working?" for common errors
 * first, then how to use the app. Each answer opens on a page of its own (Asmii, 2026-11-19).
 */
function HelpPanel({ onClose }: { onClose: () => void }) {
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState<HelpTopic | null>(null)
  const [lastRead, setLastRead] = useState<string | null>(null)
  const shown = HELP_TOPICS.filter((topic) => matches(topic, search))

  function openTopic(topic: HelpTopic) {
    setOpen(topic)
    setLastRead(topic.question)
  }

  return (
    <Modal title="Help" className="help-panel" onClose={onClose}>
      {open ? (
        <AnswerPage topic={open} onBack={() => setOpen(null)} />
      ) : (
        <>
          <label className="modal-search">
            <span className="visually-hidden">Search help</span>
            <input
              type="search"
              placeholder="Search, or type what the app says"
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setLastRead(null)
              }}
            />
          </label>
          {shown.length === 0 ? (
            <p className="sample-note">No answers match "{search.trim()}". Try another word.</p>
          ) : (
            <>
              <TopicGroup
                title="Something's not working?"
                topics={shown.filter((topic) => topic.group === 'trouble')}
                onOpen={openTopic}
                returnTo={lastRead}
              />
              <TopicGroup
                title="How do I…?"
                topics={shown.filter((topic) => topic.group !== 'trouble')}
                onOpen={openTopic}
                returnTo={lastRead}
              />
            </>
          )}
        </>
      )}
    </Modal>
  )
}

export default HelpPanel
