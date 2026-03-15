import { Outlet } from 'react-router-dom'
import EmployeeSidebar from './EmployeeSidebar'

export default function EmployeeLayout() {
  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-950 overflow-hidden transition-colors">
      <EmployeeSidebar />
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  )
}