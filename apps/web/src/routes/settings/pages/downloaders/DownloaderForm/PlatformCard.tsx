import { FC } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

export interface IPlatformCardProps {
  id: string
  providerName: string
  Icon: FC
}
const PlatformCard: FC<IPlatformCardProps> = ({ providerName, Icon, id }) => {
  const navigate = useNavigate()
  const { id: currentId } = useParams()
  const isActive = currentId === id

  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={() => navigate(`/settings/download/${id}`)}
      className={`download-platform-card${isActive ? ' is-active' : ''}`}
    >
      <span className="download-platform-top">
        <span className="download-platform-logo">
          <Icon />
        </span>
        {isActive && <span className="press-pill">ACTIVE</span>}
      </span>
      <span className="download-platform-name">{providerName}</span>
    </button>
  )
}
export default PlatformCard
