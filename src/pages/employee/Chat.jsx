import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import Topbar from '../../components/layout/Topbar'
import Avatar from '../../components/ui/Avatar'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { Send } from 'lucide-react'

export default function Chat() {
  const { profile } = useAuth()
  const [contacts, setContacts] = useState([])
  const [selected, setSelected] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)
  const bottomRef = useRef()

  useEffect(() => {
    if (profile?.id) loadContacts()
  }, [profile])

  useEffect(() => {
    if (selected) {
      loadMessages(selected.id)
      subscribeMessages(selected.id)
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
    setContacts(data || [])
    setLoading(false)
  }

  async function loadMessages(contactId) {
    const { data } = await supabase
      .from('chat_messages')
      .select('*')
      .or(`and(sender_id.eq.${profile.id},receiver_id.eq.${contactId}),and(sender_id.eq.${contactId},receiver_id.eq.${profile.id})`)
      .order('created_at', { ascending: true })
    setMessages(data || [])

    // mark as read
    await supabase
      .from('chat_messages')
      .update({ is_read: true })
      .eq('receiver_id', profile.id)
      .eq('sender_id', contactId)
  }

  function subscribeMessages(contactId) {
    const channel = supabase
      .channel('chat')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages',
        filter: `receiver_id=eq.${profile.id}`,
      }, payload => {
        if (payload.new.sender_id === contactId) {
          setMessages(prev => [...prev, payload.new])
        }
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }

  async function sendMessage() {
    if (!text.trim() || !selected) return
    const msg = {
      sender_id: profile.id,
      receiver_id: selected.id,
      message: text.trim(),
    }
    setMessages(prev => [...prev, { ...msg, id: Date.now(), created_at: new Date() }])
    setText('')
    await supabase.from('chat_messages').insert(msg)
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="Chat" subtitle="Private messaging with your team" />
      <div className="flex flex-1 overflow-hidden" style={{ height: 'calc(100vh - 73px)' }}>

        {/* Contacts */}
        <div className="w-64 border-r border-gray-200 dark:border-gray-800
                        bg-white dark:bg-gray-900 flex flex-col overflow-hidden">
          <div className="p-3 border-b border-gray-200 dark:border-gray-800">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Team members
            </p>
          </div>
          <div className="flex-1 overflow-y-auto">
            {contacts.map(c => (
              <button
                key={c.id}
                onClick={() => setSelected(c)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left
                            hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${
                  selected?.id === c.id ? 'bg-primary-50 dark:bg-primary-900/20' : ''
                }`}
              >
                <Avatar name={c.full_name} url={c.avatar_url} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {c.full_name}
                  </p>
                  <p className="text-xs text-gray-400 capitalize">{c.role}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 flex flex-col bg-gray-50 dark:bg-gray-950">
          {!selected ? (
            <div className="flex-1 flex items-center justify-center text-gray-400">
              <p className="text-sm">Select a contact to start chatting</p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="flex items-center gap-3 px-5 py-3 bg-white dark:bg-gray-900
                              border-b border-gray-200 dark:border-gray-800">
                <Avatar name={selected.full_name} url={selected.avatar_url} size="sm" />
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {selected.full_name}
                  </p>
                  <p className="text-xs text-gray-400 capitalize">{selected.role}</p>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3">
                {messages.map((msg, i) => {
                  const isMe = msg.sender_id === profile.id
                  return (
                    <div key={msg.id || i}
                      className={`flex gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
                      <Avatar
                        name={isMe ? profile.full_name : selected.full_name}
                        size="sm"
                      />
                      <div className={`max-w-xs lg:max-w-md ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                        <div className={`px-3 py-2 rounded-xl text-sm ${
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
                  )
                })}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <div className="px-5 py-3 bg-white dark:bg-gray-900
                              border-t border-gray-200 dark:border-gray-800">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={text}
                    onChange={e => setText(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendMessage()}
                    placeholder={`Message ${selected.full_name}...`}
                    className="input flex-1"
                  />
                  <button
                    onClick={sendMessage}
                    className="w-9 h-9 bg-primary-600 hover:bg-primary-800 rounded-lg
                               flex items-center justify-center text-white transition-colors"
                  >
                    <Send size={15} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}