import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import Topbar from '../../components/layout/Topbar'
import Avatar from '../../components/ui/Avatar'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { Send, Users } from 'lucide-react'

export default function AdminChat() {
  const { profile } = useAuth()
  const [contacts, setContacts] = useState([])
  const [selected, setSelected] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)
  const [unread, setUnread] = useState({})
  const bottomRef = useRef()
  const channelRef = useRef(null)

  useEffect(() => {
    if (profile?.id) {
      loadContacts()
      loadUnreadCounts()
    }
  }, [profile])

  useEffect(() => {
    if (selected) {
      loadMessages(selected.id)
      subscribeMessages(selected.id)
    }
    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
      }
    }
  }, [selected])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function loadContacts() {
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, role, department, avatar_url')
      .neq('id', profile.id)
      .eq('is_active', true)
      .order('full_name')
    setContacts(data || [])
    setLoading(false)
  }

  async function loadUnreadCounts() {
    const { data } = await supabase
      .from('chat_messages')
      .select('sender_id')
      .eq('receiver_id', profile.id)
      .eq('is_read', false)

    const counts = {}
    data?.forEach(m => {
      counts[m.sender_id] = (counts[m.sender_id] || 0) + 1
    })
    setUnread(counts)
  }

  async function loadMessages(contactId) {
    const { data } = await supabase
      .from('chat_messages')
      .select('*')
      .or(
        `and(sender_id.eq.${profile.id},receiver_id.eq.${contactId}),` +
        `and(sender_id.eq.${contactId},receiver_id.eq.${profile.id})`
      )
      .order('created_at', { ascending: true })

    setMessages(data || [])

    // Mark as read
    await supabase
      .from('chat_messages')
      .update({ is_read: true })
      .eq('receiver_id', profile.id)
      .eq('sender_id', contactId)

    setUnread(prev => {
      const updated = { ...prev }
      delete updated[contactId]
      return updated
    })
  }

  function subscribeMessages(contactId) {
    // Remove old channel
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current)
    }

    const channel = supabase
      .channel(`admin-chat-${profile.id}-${contactId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
        },
        (payload) => {
          const msg = payload.new
          const isRelevant =
            (msg.sender_id === profile.id && msg.receiver_id === contactId) ||
            (msg.sender_id === contactId && msg.receiver_id === profile.id)

          if (isRelevant) {
            setMessages(prev => {
              // Duplicate check
              if (prev.find(m => m.id === msg.id)) return prev
              return [...prev, msg]
            })

            // Mark as read if received
            if (msg.receiver_id === profile.id) {
              supabase
                .from('chat_messages')
                .update({ is_read: true })
                .eq('id', msg.id)
            }
          }
        }
      )
      .subscribe()

    channelRef.current = channel
  }

  async function sendMessage() {
    if (!text.trim() || !selected) return

    const msgText = text.trim()
    setText('')

    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        sender_id: profile.id,
        receiver_id: selected.id,
        message: msgText,
        is_read: false,
      })
      .select()
      .single()

    if (error) {
      console.error('Send error:', error)
      setText(msgText)
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const totalUnread = Object.values(unread).reduce((a, b) => a + b, 0)

  if (loading) return <LoadingSpinner />

  return (
    <div className="flex flex-col min-h-full">
      <Topbar
        title="Chat"
        subtitle={totalUnread > 0 ? `${totalUnread} unread messages` : 'Team messaging'}
      />

      <div
        className="flex flex-1 overflow-hidden"
        style={{ height: 'calc(100vh - 73px)' }}
      >
        {/* Contacts sidebar */}
        <div className="flex flex-col flex-shrink-0 overflow-hidden bg-white border-r border-gray-200 w-72 dark:border-gray-800 dark:bg-gray-900">

          <div className="p-3 border-b border-gray-200 dark:border-gray-800">
            <div className="flex items-center gap-2">
              <Users size={14} className="text-gray-400" />
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                All employees ({contacts.length})
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {contacts.map(c => (
              <button
                key={c.id}
                onClick={() => setSelected(c)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left
                            hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors
                            border-b border-gray-50 dark:border-gray-800/50 ${
                  selected?.id === c.id
                    ? 'bg-primary-50 dark:bg-primary-900/20 border-l-2 border-l-primary-500'
                    : ''
                }`}
              >
                <div className="relative flex-shrink-0">
                  <Avatar name={c.full_name} url={c.avatar_url} size="sm" />
                  {unread[c.id] > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500
                                     text-white text-[9px] font-bold rounded-full
                                     flex items-center justify-center">
                      {unread[c.id] > 9 ? '9+' : unread[c.id]}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm truncate ${
                    unread[c.id] > 0
                      ? 'font-semibold text-gray-900 dark:text-white'
                      : 'font-medium text-gray-800 dark:text-gray-200'
                  }`}>
                    {c.full_name}
                  </p>
                  <p className="text-xs text-gray-400 capitalize">
                    {c.role} · {c.department || '—'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Chat area */}
        <div className="flex flex-col flex-1 overflow-hidden bg-gray-50 dark:bg-gray-950">
          {!selected ? (
            <div className="flex flex-col items-center justify-center flex-1 gap-3 text-gray-400">
              <div className="flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full dark:bg-gray-800">
                <Send size={24} className="text-gray-300" />
              </div>
              <p className="text-sm font-medium">Select a contact to start chatting</p>
              <p className="text-xs text-gray-300">
                {contacts.length} team members available
              </p>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="flex items-center flex-shrink-0 gap-3 px-5 py-3 bg-white border-b border-gray-200 dark:bg-gray-900 dark:border-gray-800">
                <Avatar
                  name={selected.full_name}
                  url={selected.avatar_url}
                  size="sm"
                />
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {selected.full_name}
                  </p>
                  <p className="text-xs text-gray-400 capitalize">
                    {selected.role} · {selected.department || '—'}
                  </p>
                </div>
              </div>

              {/* Messages */}
              <div className="flex flex-col flex-1 gap-3 px-5 py-4 overflow-y-auto">
                {messages.length === 0 ? (
                  <div className="flex items-center justify-center flex-1 text-gray-400">
                    <p className="text-sm">
                      No messages yet — say hello!
                    </p>
                  </div>
                ) : (
                  messages.map((msg, i) => {
                    const isMe = msg.sender_id === profile.id
                    const showTime = i === 0 ||
                      new Date(msg.created_at) - new Date(messages[i - 1]?.created_at) > 300000

                    return (
                      <div key={msg.id || i}>
                        {showTime && (
                          <div className="flex justify-center my-2">
                            <span className="text-[10px] text-gray-400 bg-gray-100
                                             dark:bg-gray-800 px-3 py-1 rounded-full">
                              {new Date(msg.created_at).toLocaleString('en-PK', {
                                month: 'short', day: 'numeric',
                                hour: '2-digit', minute: '2-digit'
                              })}
                            </span>
                          </div>
                        )}
                        <div className={`flex gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
                          <Avatar
                            name={isMe ? profile.full_name : selected.full_name}
                            url={isMe ? profile.avatar_url : selected.avatar_url}
                            size="sm"
                          />
                          <div className={`max-w-xs lg:max-w-md flex flex-col
                                          ${isMe ? 'items-end' : 'items-start'}`}>
                            <div className={`px-3 py-2 rounded-2xl text-sm
                                            leading-relaxed ${
                              isMe
                                ? 'bg-primary-600 text-white rounded-tr-none'
                                : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-tl-none border border-gray-200 dark:border-gray-700'
                            }`}>
                              {msg.message}
                            </div>
                            <span className="text-[10px] text-gray-400 mt-1">
                              {new Date(msg.created_at).toLocaleTimeString('en-PK', {
                                hour: '2-digit', minute: '2-digit'
                              })}
                            </span>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <div className="flex-shrink-0 px-5 py-3 bg-white border-t border-gray-200 dark:bg-gray-900 dark:border-gray-800">
                <div className="flex items-end gap-2">
                  <textarea
                    value={text}
                    onChange={e => setText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={`Message ${selected.full_name}... (Enter to send)`}
                    rows={1}
                    className="input flex-1 resize-none py-2.5 min-h-[42px] max-h-[120px]"
                    style={{ height: 'auto' }}
                    onInput={e => {
                      e.target.style.height = 'auto'
                      e.target.style.height = e.target.scrollHeight + 'px'
                    }}
                  />
                  <button
                    onClick={sendMessage}
                    disabled={!text.trim()}
                    className="flex items-center justify-center flex-shrink-0 w-10 h-10 text-white transition-colors bg-primary-600 hover:bg-primary-800 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl"
                  >
                    <Send size={15} />
                  </button>
                </div>
                <p className="text-[10px] text-gray-400 mt-1.5">
                  Enter to send · Shift+Enter for new line
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}