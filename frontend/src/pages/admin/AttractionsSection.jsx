import { useCallback, useEffect, useState } from 'react'
import { listPendingAttractions, setAttractionStatus } from '../../services/adminApi'

export default function AttractionsSection({ active, refreshKey, showStatus }) {
  const [items, setItems] = useState(null)
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async function () {
    try {
      const data = await listPendingAttractions()
      setItems(data.items)
    } catch (error) {
      setItems([])
      showStatus(error.message, 'error')
    }
  }, [showStatus])

  // reload each time the tab is opened, so new submissions show up
  useEffect(function () {
    if (active && refreshKey > 0) {
      load()
    }
  }, [active, refreshKey, load])

  async function decide(item, status) {
    setBusyId(item._id)
    try {
      await setAttractionStatus(item._id, status)
      showStatus(item.name + ' ' + status + '.', 'success')
      await load()
    } catch (error) {
      showStatus(error.message, 'error')
    } finally {
      setBusyId('')
    }
  }

  return (
    <section id="section-attractions" className={'admin-section' + (active ? '' : ' hidden')}>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Pending attractions</h2>
          <span className="badge">{items ? items.length : 0} pending</span>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Category</th>
                <th>Town</th>
                <th>Description</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items === null && (
                <tr><td colSpan={5} className="empty-state">Loading attractions…</td></tr>
              )}
              {items !== null && items.length === 0 && (
                <tr><td colSpan={5} className="empty-state">No attractions are waiting for approval.</td></tr>
              )}
              {items !== null && items.map(function (item) {
                return (
                  <tr key={item._id}>
                    <td>{item.name}</td>
                    <td>{item.category}</td>
                    <td>{item.town}</td>
                    <td>{item.description}</td>
                    <td>
                      <div className="action-inline">
                        <button type="button" className="small-button" disabled={busyId === item._id}
                          onClick={function () { decide(item, 'approved') }}>
                          Approve
                        </button>
                        <button type="button" className="small-button" disabled={busyId === item._id}
                          onClick={function () { decide(item, 'rejected') }}>
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
