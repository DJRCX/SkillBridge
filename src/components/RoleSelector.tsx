import type { Role } from '../engine/types'

interface RoleSelectorProps {
  roles: Role[]
  onSelectRole: (roleId: string) => void
}

export function RoleSelector({ roles, onSelectRole }: RoleSelectorProps) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 py-12">
      <header className="text-center mb-10 max-w-2xl">
        <img
          src="/Logo/onlytext.png"
          alt="SkillBridge"
          className="h-30 sm:h-30 mx-auto"
        />
        <h1 className="sr-only">SkillBridge</h1>
        <p className="text-lg text-gray-600">
          Choose your target role, tell us what you already know, and get a
          personalized learning path — ordered by prerequisites, with
          resources for every step.
        </p>
      </header>

      <main className="w-full max-w-3xl">
        <h2 className="text-xl font-semibold text-gray-800 mb-4 text-center">
          Where do you want to go?
        </h2>

        <div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          role="list"
          aria-label="Available roles"
        >
          {roles.map((role) => (
            <button
              key={role.id}
              onClick={() => onSelectRole(role.id)}
              className="group relative flex flex-col items-start p-5 bg-white rounded-lg border border-gray-200 shadow-sm hover:border-indigo-400 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-all text-left cursor-pointer"
              aria-label={`Select ${role.name} — ${role.track} track`}
            >
              <span className="inline-block text-xs font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded mb-2">
                {role.track}
              </span>
              <h3 className="text-lg font-semibold text-gray-900 group-hover:text-indigo-700 transition-colors">
                {role.name}
              </h3>
              <p className="mt-1 text-sm text-gray-500 leading-relaxed">
                {role.description}
              </p>
            </button>
          ))}
        </div>
      </main>
    </div>
  )
}
