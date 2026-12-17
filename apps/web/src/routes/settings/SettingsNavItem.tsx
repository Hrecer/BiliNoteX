import type { JSX } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'

export interface IMenuProps {
  id: string
  name: string
  icon: JSX.Element
  path: string
}

const SettingsNavItem: ({ menuItem }: { menuItem: IMenuProps }) => JSX.Element = ({ menuItem }) => {
  const location = useLocation()
  const navigate = useNavigate()
  const isActive =
    location.pathname.startsWith(menuItem.path + '/') || location.pathname === menuItem.path

  return (
    <button
      type="button"
      onClick={() => navigate(menuItem.path)}
      className={cn('press-nav-item w-full', isActive && 'is-active')}
    >
      <span className="flex h-5 w-5 shrink-0 items-center justify-center [&>svg]:h-[19px] [&>svg]:w-[19px]">
        {menuItem.icon}
      </span>
      <span>{menuItem.name}</span>
    </button>
  )
}

export default SettingsNavItem
