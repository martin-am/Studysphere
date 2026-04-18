// src/GroupsPage.jsx
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { UsersRound, Key, Library, Search, List, LayoutGrid, Grid3X3 } from 'lucide-react';
import { useGroups } from '../features/groups/hooks/useGroups';
import { supabase } from '../supabaseClient';
import GroupCard from '../features/groups/components/GroupCard';
import CreateGroupModal from '../features/groups/components/CreateGroupModal';
import JoinGroupModal from '../features/groups/components/JoinGroupModal';
import SignInModal from '../components/SignInModal';
import '../features/groups/Groups.css';

export default function GroupsPage() {
    const navigate = useNavigate();
    const { myGroups, publicGroups, loading, createGroup, joinGroup, joinByCode } = useGroups();

    const [activeTab, setActiveTab] = useState('my');
    const [viewMode, setViewMode] = useState(() => {
        return localStorage.getItem('groupsViewMode') || 'grid';
    });

    const handleViewModeChange = (mode) => {
        setViewMode(mode);
        localStorage.setItem('groupsViewMode', mode);
    };
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showJoinModal, setShowJoinModal] = useState(false);
    const [showSignInModal, setShowSignInModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [user, setUser] = useState(() => {
        // Synchronously bypass the guest UI flash if an offline auth token exists
        const hasSession = Object.keys(localStorage).some(k => k.startsWith('sb-') && k.endsWith('-auth-token'));
        return hasSession ? true : null;
    });

    useEffect(() => {
        // Initial fetch
        supabase.auth.getUser().then(({ data }) => setUser(data.user));

        // Listen for auth state changes (e.g., signing in from another component)
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            (_event, session) => {
                setUser(session?.user || null);
            }
        );

        return () => subscription.unsubscribe();
    }, []);

    // Filter public groups by search
    const filteredPublic = publicGroups.filter(g =>
        g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        g.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (g.topic && g.topic.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    const handleOpenGroup = (groupId) => {
        navigate(`/groups/${groupId}`);
    };

    if (!user) {
        return (
            <div className="groups-page groups-page--guest">
                <h1 className="groups-guest-page-title">Study Groups</h1>
                <div className="groups-guest-card" role="status">
                    <div className="groups-guest-icon-wrap" aria-hidden>
                        <UsersRound size={26} strokeWidth={1.75} />
                    </div>
                    <div className="groups-guest-body">
                        <h2 className="groups-guest-heading">Sign in to use groups</h2>
                        <p className="groups-guest-subtitle">
                            Create a group, join with an invite code, or browse public groups—accounts keep the list tied to real classmates.
                        </p>
                        <div className="groups-guest-actions">
                            <button
                                type="button"
                                className="groups-guest-cta"
                                onClick={() => setShowSignInModal(true)}
                            >
                                Sign in
                            </button>
                            <button
                                type="button"
                                className="groups-guest-ghost"
                                onClick={() => navigate('/feed')}
                            >
                                Back to feed
                            </button>
                        </div>
                    </div>
                </div>
                {showSignInModal && createPortal(
                    <SignInModal
                        isOpen={showSignInModal}
                        onClose={() => setShowSignInModal(false)}
                        onSuccess={(loggedInUser) => setUser(loggedInUser)}
                    />,
                    document.body
                )}
            </div>
        );
    }

    return (
        <div className="groups-page groups-page--signed">
            <div className="groups-header">
                <h1 className="groups-title">Study Groups</h1>
                <div className="groups-header-actions">
                    <button
                        className="groups-code-btn"
                        onClick={() => setShowJoinModal(true)}
                        title="Join with invite code"
                    >
                        <Key size={18} />
                    </button>
                    <button
                        className="groups-create-btn"
                        onClick={() => setShowCreateModal(true)}
                    >
                        + Create
                    </button>
                </div>
            </div>

            {/* Tabs and View Toggles */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', gap: '16px', flexWrap: 'wrap' }}>
                <div className="groups-tabs" style={{ marginBottom: 0, flex: 1, maxWidth: '300px', minWidth: '220px' }}>
                    <button
                        className={`groups-tab ${activeTab === 'my' ? 'active' : ''}`}
                        onClick={() => setActiveTab('my')}
                    >
                        My Groups ({myGroups.length})
                    </button>
                    <button
                        className={`groups-tab ${activeTab === 'browse' ? 'active' : ''}`}
                        onClick={() => setActiveTab('browse')}
                    >
                        Browse
                    </button>
                </div>

                <div className="view-toggle-container">
                    <button
                        className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
                        onClick={() => handleViewModeChange('list')}
                        aria-label="List view"
                        title="List View"
                    >
                        <List size={18} />
                    </button>
                    <button
                        className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                        onClick={() => handleViewModeChange('grid')}
                        aria-label="Large grid view"
                        title="Large Grid"
                    >
                        <LayoutGrid size={18} />
                    </button>
                    <button
                        className={`view-toggle-btn ${viewMode === 'grid-small' ? 'active' : ''}`}
                        onClick={() => handleViewModeChange('grid-small')}
                        aria-label="Small grid view"
                        title="Small Grid"
                    >
                        <Grid3X3 size={18} />
                    </button>
                </div>
            </div>

            {/* Search (Browse tab only) */}
            {activeTab === 'browse' && (
                <div className="groups-search">
                    <input
                        className="groups-search-input"
                        placeholder="Search by name, subject, or topic…"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            )}

            {/* Content */}
            <div className="groups-content">
                {loading ? (
                    <div className="groups-loading">
                        <div className="groups-spinner" />
                        <p>Loading groups…</p>
                    </div>
                ) : activeTab === 'my' ? (
                    myGroups.length === 0 ? (
                        <div className="groups-empty">
                            <div className="groups-empty-icon-wrap" aria-hidden>
                                <Library size={26} strokeWidth={1.75} />
                            </div>
                            <h3>No groups yet</h3>
                            <p>Create a study group or browse public groups to get started.</p>
                            <button
                                className="groups-create-btn"
                                onClick={() => setShowCreateModal(true)}
                            >
                                + Create Your First Group
                            </button>
                        </div>
                    ) : (
                        <div className={`groups-grid view-${viewMode}`}>
                            {myGroups.map(group => (
                                <GroupCard
                                    key={group.id}
                                    group={group}
                                    isMember={true}
                                    onOpen={handleOpenGroup}
                                />
                            ))}
                        </div>
                    )
                ) : (
                    filteredPublic.length === 0 ? (
                        <div className="groups-empty">
                            <div className="groups-empty-icon-wrap" aria-hidden>
                                <Search size={26} strokeWidth={1.75} />
                            </div>
                            <h3>No groups found</h3>
                            <p>{searchQuery ? 'Try a different search term.' : 'Be the first to create a public group!'}</p>
                        </div>
                    ) : (
                        <div className={`groups-grid view-${viewMode}`}>
                            {filteredPublic.map(group => (
                                <GroupCard
                                    key={group.id}
                                    group={group}
                                    isMember={myGroups.some(mg => mg.id === group.id)}
                                    onJoin={joinGroup}
                                    onOpen={handleOpenGroup}
                                />
                            ))}
                        </div>
                    )
                )}
            </div>

            {/* Modals */}
            {showCreateModal && (
                <CreateGroupModal
                    onClose={() => setShowCreateModal(false)}
                    onSubmit={createGroup}
                />
            )}
            {showJoinModal && (
                <JoinGroupModal
                    onClose={() => setShowJoinModal(false)}
                    onJoinByCode={joinByCode}
                />
            )}
        </div>
    );
}