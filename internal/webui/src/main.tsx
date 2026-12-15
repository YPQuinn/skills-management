import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ToneMotionRoot } from '@/components/ui/motion-root'
import { ThemeProvider } from './theme-provider'
import App from './App'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename="/">
      <ThemeProvider>
        <ToneMotionRoot>
          <App />
        </ToneMotionRoot>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
)
