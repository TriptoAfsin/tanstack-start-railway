import { createCsrfMiddleware, createStart } from '@tanstack/react-start'

// Global Start configuration. Exporting a startInstance replaces Start's default CSRF middleware for server
// functions, so it's added back explicitly here. Add your own request or function middleware to these lists.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === 'serverFn',
})

export const startInstance = createStart(() => ({
  requestMiddleware: [csrfMiddleware],
}))
