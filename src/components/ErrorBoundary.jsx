// 错误边界 — 捕获子组件渲染错误，防止白屏
import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary 捕获错误:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', minHeight: '80vh', padding: 40,
          textAlign: 'center',
        }}>
          <span style={{ fontSize: 64, marginBottom: 16 }}>🐾</span>
          <h2 style={{ fontSize: 18, color: 'var(--text)', marginBottom: 8 }}>哎呀，出了点小问题</h2>
          <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 20, lineHeight: 1.6 }}>
            应用遇到了一个意外错误<br />请尝试刷新页面
          </p>
          <button onClick={() => { this.setState({ error: null }); window.location.reload() }}
            style={{
              padding: '12px 28px', borderRadius: 14, border: 'none', cursor: 'pointer',
              background: 'var(--primary)', color: '#fff', fontSize: 15, fontWeight: 600,
            }}>
            🔄 刷新页面
          </button>
          {this.props.showDetails && (
            <details style={{ marginTop: 20, maxWidth: 360, textAlign: 'left' }}>
              <summary style={{ fontSize: 12, color: 'var(--text-muted)', cursor: 'pointer' }}>错误详情</summary>
              <pre style={{ fontSize: 11, color: 'var(--danger)', marginTop: 8,
                background: 'var(--bg)', padding: 12, borderRadius: 8, overflow: 'auto', maxHeight: 200 }}>
                {this.state.error.message}{'\n'}{this.state.error.stack}
              </pre>
            </details>
          )}
        </div>
      )
    }
    return this.props.children
  }
}
