import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import App from './App'
import { getErrorMessage, ApiError } from './locale-dictionary'

if (typeof window !== 'undefined') {
  window.matchMedia =
    window.matchMedia ||
    function () {
      return {
        matches: false,
        addListener: function () {},
        removeListener: function () {},
        addEventListener: function () {},
        removeEventListener: function () {},
        dispatchEvent: function () {
          return false
        },
      }
    }
}

describe('WebUI Client Fallbacks vs Server Verbatim Errors', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.lang = 'en'
    document.title = 'Skill Manager'
    vi.restoreAllMocks()
  })

  it('maps native browser TypeError/Error to localized Chinese fallback keys while preserving ApiError.message verbatim', () => {
    const nativeNetErr = new TypeError('Failed to fetch')
    const serverApiErr = new ApiError('Server raw error: DB write lock failed')

    // Status / Setup
    expect(getErrorMessage(nativeNetErr, 'zh-CN', 'errSetupFailed')).toBe('初始化失败')
    expect(getErrorMessage(serverApiErr, 'zh-CN', 'errSetupFailed')).toBe('Server raw error: DB write lock failed')

    // Source register / check
    expect(getErrorMessage(nativeNetErr, 'zh-CN', 'errRegisteringSourceFailed')).toBe('注册来源失败')
    expect(getErrorMessage(nativeNetErr, 'zh-CN', 'errCheckingSourceFailed')).toBe('检查来源失败')
    expect(getErrorMessage(serverApiErr, 'zh-CN', 'errCheckingSourceFailed')).toBe(
      'Server raw error: DB write lock failed',
    )

    // Skill load / import / replace
    expect(getErrorMessage(nativeNetErr, 'zh-CN', 'errSkillNotFound')).toBe('未找到技能')
    expect(getErrorMessage(nativeNetErr, 'zh-CN', 'errImportingSkillsFailed')).toBe('导入技能失败')
    expect(getErrorMessage(serverApiErr, 'zh-CN', 'errImportingSkillsFailed')).toBe(
      'Server raw error: DB write lock failed',
    )

    // English verification
    expect(getErrorMessage(nativeNetErr, 'en', 'errRegisteringSourceFailed')).toBe(
      'Registering the Source failed',
    )
    expect(getErrorMessage(serverApiErr, 'en', 'errRegisteringSourceFailed')).toBe(
      'Server raw error: DB write lock failed',
    )
  })

  it('renders server raw error.message verbatim in status alert while translating status fallback in zh mode', async () => {
    localStorage.setItem('locale', 'zh-CN')

    vi.spyOn(window, 'fetch').mockImplementation(async (url) => {
      if (String(url).endsWith('/api/v1/status')) {
        return new Response(JSON.stringify({ error: { message: 'Server raw error: DB read failure' } }), {
          status: 500,
        })
      }
      return new Response('Not found', { status: 404 })
    })

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByText('服务器错误')).toBeTruthy()
      expect(screen.getByText('获取应用状态失败：Server raw error: DB read failure')).toBeTruthy()
    })
  })

  it('renders localized Chinese client setup error when setup fails with generic error', async () => {
    localStorage.setItem('locale', 'zh-CN')

    vi.spyOn(window, 'fetch').mockImplementation(async (url) => {
      const urlStr = String(url)
      if (urlStr.endsWith('/api/v1/status')) return new Response(JSON.stringify({ state: 'uninitialized' }))
      if (urlStr.endsWith('/api/v1/setup')) return new Response(JSON.stringify({}), { status: 500 })
      return new Response('Not found', { status: 404 })
    })

    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/setup']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('button', { name: '初始化' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '初始化' }))

    expect(await screen.findByText('初始化失败')).toBeTruthy()
  })
})

describe('Backend error.code localization', () => {
  const coded = (code: string, message = 'server detail') =>
    new ApiError(message, 'unknownError', undefined, code)

  it('keeps the specific server message in English', () => {
    expect(getErrorMessage(coded('conflict', 'a Source named "x" is already registered'), 'en')).toBe(
      'a Source named "x" is already registered',
    )
    expect(getErrorMessage(coded('locked', 'another skillctl process is writing the Skill Store'), 'en')).toBe(
      'another skillctl process is writing the Skill Store',
    )
  })

  it('uses the caller fallback when the server sent no message, and the code summary last', () => {
    const codeOnly = new ApiError('', 'errSourceNotFound', undefined, 'not_found')
    expect(getErrorMessage(codeOnly, 'en')).toBe('Source not found')
    expect(getErrorMessage(codeOnly, 'zh-CN')).toBe('未找到来源')
    const bare = new ApiError('', undefined, undefined, 'locked')
    expect(getErrorMessage(bare, 'en')).toBe('Another Skill Manager process is busy. Try again shortly.')
    expect(getErrorMessage(bare, 'zh-CN')).toBe('另一个 Skill Manager 进程正在操作，请稍后重试。')
  })

  it('shows only the Chinese summary for fixed-state codes', () => {
    const fixed: [string, string][] = [
      ['locked', '另一个 Skill Manager 进程正在操作，请稍后重试。'],
      ['not_initialized', 'Skill Manager 尚未初始化。'],
      ['already_initialized', 'Skill Manager 已初始化。'],
      ['state_missing', '状态数据库缺失。'],
      ['forbidden', '请求被拒绝。'],
      ['unsupported_media_type', '不支持的内容类型，需要 JSON。'],
      ['cancelled', '已取消'],
    ]
    for (const [code, summary] of fixed) {
      expect(getErrorMessage(coded(code, 'english detail'), 'zh-CN')).toBe(summary)
    }
  })

  it('prefixes the Chinese summary to the server detail for context-bearing codes', () => {
    const detailed: [string, string][] = [
      ['not_found', '未找到'],
      ['conflict', '冲突'],
      ['source_unavailable', '来源不可用'],
      ['target_conflict', '目标冲突'],
      ['target_invalid', '目标无效'],
      ['target_redirected', '目标已重定向'],
      ['invalid_config', '配置无效'],
      ['invalid_argument', '参数无效'],
      ['bad_request', '请求无效'],
      ['import_failed', '导入失败'],
      ['recovery_failed', '恢复失败'],
      ['sync_failed', '同步失败'],
      ['internal', '内部错误'],
    ]
    for (const [code, summary] of detailed) {
      expect(getErrorMessage(coded(code, 'Skill 7 detail'), 'zh-CN')).toBe(`${summary}：Skill 7 detail`)
    }
  })

  it('falls back to the server message for unknown codes and codeless errors', () => {
    expect(getErrorMessage(coded('brand_new_code', 'raw'), 'zh-CN')).toBe('raw')
    expect(getErrorMessage(coded('constructor', 'raw'), 'zh-CN')).toBe('raw')
    expect(getErrorMessage(new ApiError('raw'), 'zh-CN')).toBe('raw')
  })

  it('renders a Chinese summary for a coded server error in the zh-CN UI', async () => {
    localStorage.setItem('locale', 'zh-CN')
    vi.spyOn(window, 'fetch').mockImplementation(async (url) => {
      if (String(url).endsWith('/api/v1/status')) {
        return new Response(JSON.stringify({ error: { message: 'another skillctl process is writing the Skill Store', code: 'locked' } }), {
          status: 423,
        })
      }
      return new Response('Not found', { status: 404 })
    })

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      await screen.findByText('获取应用状态失败：另一个 Skill Manager 进程正在操作，请稍后重试。'),
    ).toBeTruthy()
  })
})
