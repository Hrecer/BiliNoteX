import { Outlet } from 'react-router-dom'
import React from 'react'

interface ISettingLayoutProps {
  Menu: React.ReactNode
}
const SettingLayout = ({ Menu }: ISettingLayoutProps) => {
  return (
    <div className="press-shell">
      <div className="press-frame">
        <aside className="press-side press-settings-nav">{Menu}</aside>
        <main className="h-full min-w-0 flex-1 overflow-hidden bg-paper">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
export default SettingLayout
