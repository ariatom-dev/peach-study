import { Component } from 'react'

// Keeps one broken screen from blanking the whole app: shows a friendly message and a way back.
export default class Boundary extends Component {
  state = { err: null }
  static getDerivedStateFromError(err) { return { err } }
  componentDidCatch(err) { try { console.error(err) } catch { /* ignore */ } }
  render() {
    if (!this.state.err) return this.props.children
    return <div className="panel boundary-card" role="alert"><strong>This screen hit a snag.</strong><p className="muted">Your decks and cards are safe. Go back and try again.</p><div className="boundary-actions"><button type="button" className="primary-button" onClick={() => { this.setState({ err: null }); this.props.onReset?.() }}>Go back</button></div></div>
  }
}
