// src/GroupDetailPage.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTheme } from './ThemeContext';
import { supabase } from './supabaseClient';
import { getGroupById } from './services/groupService';
import { useGroupMessages } from './hooks/useGroupMessages';
import { useGroupMembers } from './hooks/useGroupMembers';
import { leaveGroup, dissolveGroup } from './services/groupService';
import ChatWindow from './components/ChatWindow';
import MembersList from './components/MembersList';
import FileSharePanel from './components/FileSharePanel';
import GroupSettings from './components/GroupSettings';
import './Groups.css';

export default function GroupDetailPage() {
    const { groupId } = useParams();
    const navigate = useNavigate();
    const { theme } = useTheme();
    const isDark = theme === 'dark';

    const [group, setGroup] = useState(null);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [sidebarTab, setSidebarTab] = useState('members');
    const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth > 680);

    const { messages, loading: msgsLoading, hasMore, sendMessage, sendFile, loadMore } = useGroupMessages(groupId);
    const { members, loading: membersLoading, removeMember, muteMember } = useGroupMembers(groupId);

    // Fetch group info and user
    useEffect(() => {
        const init = async () => {
            try {
                const { data: { user: authUser } } = await supabase.auth.getUser();
                setUser(authUser);

                if (!authUser) {
                    navigate('/profile');
                    return;
                }

                const groupData = await getGroupById(groupId);
                setGroup(groupData);
            } catch (err) {
                console.error('Error loading group:', err);
                navigate('/groups');
            } finally {
                setLoading(false);
            }
        };

        init();
    }, [groupId, navigate]);

    const isCreator = group?.created_by === user?.id;

    const handleLeave = async () => {
        try {
            await leaveGroup(groupId);
            navigate('/groups');
        } catch (err) {
            console.error('Error leaving group:', err);
        }
    };

    const handleDissolve = async () => {
        try {
            await dissolveGroup(groupId);
            navigate('/groups');
        } catch (err) {
            console.error('Error dissolving group:', err);
        }
    };

    if (loading || !group) {
        return (
            <div className="group-detail-page" style={{ alignItems: 'center', justifyContent: 'center' }}>
                <div className="groups-spinner" />
            </div>
        );
    }

    const sessionInfo = group.session_time
        ? new Date(group.session_time).toLocaleString('en-US', {
            month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
        })
        : null;

    return (
        <div className="group-detail-page">
            {/* Header */}
            <div className="group-detail-header">
                <button className="group-detail-back" onClick={() => navigate('/groups')}>
                    ←
                </button>
                <div className="group-detail-info">
                    <h2 className="group-detail-name">{group.name}</h2>
                    <div className="group-detail-meta">
                        {group.subject}
                        {sessionInfo && ` · ${sessionInfo}`}
                        {` · ${members.length} member${members.length !== 1 ? 's' : ''}`}
                    </div>
                </div>
                <div className="group-detail-actions">
                    {/* Toggle sidebar on mobile */}
                    <button
                        className="group-detail-action-btn"
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        title="Toggle sidebar"
                    >
                        ☰
                    </button>
                </div>
            </div>

            {/* Body */}
            <div className="group-detail-body">
                {/* Chat */}
                <div className="group-detail-chat">
                    <ChatWindow
                        messages={messages}
                        loading={msgsLoading}
                        hasMore={hasMore}
                        sendMessage={sendMessage}
                        sendFile={sendFile}
                        loadMore={loadMore}
                        currentUserId={user?.id}
                    />
                </div>

                {/* Sidebar Overlay (Mobile Only) */}
                {sidebarOpen && (
                    <div
                        className="mobile-sidebar-overlay"
                        onClick={() => setSidebarOpen(false)}
                    />
                )}
                <div className={`group-detail-sidebar ${sidebarOpen ? 'open' : ''}`}>
                    <div className="sidebar-tabs">
                        <button
                            className={`sidebar-tab ${sidebarTab === 'members' ? 'active' : ''}`}
                            onClick={() => setSidebarTab('members')}
                        >
                            Members
                        </button>
                        <button
                            className={`sidebar-tab ${sidebarTab === 'files' ? 'active' : ''}`}
                            onClick={() => setSidebarTab('files')}
                        >
                            Files
                        </button>
                        <button
                            className={`sidebar-tab ${sidebarTab === 'settings' ? 'active' : ''}`}
                            onClick={() => setSidebarTab('settings')}
                        >
                            Settings
                        </button>
                    </div>
                    <div className="sidebar-content">
                        {sidebarTab === 'members' && (
                            <MembersList
                                members={members}
                                loading={membersLoading}
                                currentUserId={user?.id}
                                isCreator={isCreator}
                                onRemove={removeMember}
                                onMute={muteMember}
                            />
                        )}
                        {sidebarTab === 'files' && (
                            <FileSharePanel groupId={groupId} />
                        )}
                        {sidebarTab === 'settings' && (
                            <GroupSettings
                                group={group}
                                isCreator={isCreator}
                                onLeave={handleLeave}
                                onDissolve={handleDissolve}
                            />
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
