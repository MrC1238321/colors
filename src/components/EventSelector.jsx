import { EVENT_POOLS } from '../lib/constants'

export default function EventSelector({ actCategory, onSelect }) {
  const pool = EVENT_POOLS[actCategory] || []

  return (
    <div className="event-selector">
      {pool.map(event => (
        <div key={event.id} className="event-card" onClick={() => onSelect?.(event)}>
          <div className="event-header">
            <span className="event-name">{event.name}</span>
            <div className="event-tags">
              {event.tags.map(t => (
                <span key={t} className={`tag tag-${t}`}>{t.toUpperCase()}</span>
              ))}
            </div>
          </div>
          <div className="event-desc">{event.description}</div>
        </div>
      ))}
    </div>
  )
}
