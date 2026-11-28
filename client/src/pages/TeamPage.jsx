import React, { useState, useEffect, useMemo } from 'react';
import { UserPlus, Search, Mail, Users, Sparkles, AlertCircle, FolderKanban, Loader2 } from 'lucide-react';
import Avatar from '../components/common/Avatar';
import SearchBar from '../components/common/SearchBar';
import { getUsers } from '../services/api';
import '../styles/team.css';

export const TeamPage = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');

  const departments = [
    'all',
    'Engineering',
    'Product Design',
    'Quality Assurance',
    'Product',
    'Operations',
  ];

  const fetchTeamMembers = async (search = '') => {
    setLoading(true);
    setError(null);
    try {
      const data = await getUsers(search);
      if (data && data.users) {
        setMembers(data.users);
      }
    } catch (err) {
      console.error('Failed to load team members:', err);
      setError(err.response?.data?.message || err.message || 'Unable to load registered team members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeamMembers(searchQuery);
  }, [searchQuery]);

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      const matchesDept =
        departmentFilter === 'all' ||
        (m.department && m.department.toLowerCase() === departmentFilter.toLowerCase());

      return matchesDept;
    });
  }, [members, departmentFilter]);

  return (
    <div className="team-page">
      {/* Header */}
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Team Directory & Collaboration</h1>
          <p className="page-subtitle">
            Collaborate across departments, discover registered colleagues, and view project memberships
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div
            style={{
              padding: '0.4rem 0.85rem',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-full)',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
            }}
          >
            {members.length} Registered {members.length === 1 ? 'User' : 'Users'}
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="toolbar-row">
        <div className="filter-tabs">
          {departments.map((dept) => (
            <button
              key={dept}
              className={`filter-tab ${
                departmentFilter === dept ? 'active' : ''
              }`}
              onClick={() => setDepartmentFilter(dept)}
            >
              {dept === 'all' ? 'All Departments' : dept}
            </button>
          ))}
        </div>

        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search by name, username, or email..."
        />
      </div>

      {/* Error Alert */}
      {error && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: 'var(--radius-md)',
            padding: '0.85rem 1.25rem',
            color: '#b91c1c',
            fontSize: '0.875rem',
            marginBottom: '1.25rem',
          }}
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Members Grid / Loading / Empty State */}
      {loading ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '5rem 2rem',
            color: 'var(--text-muted)',
            gap: '0.75rem',
          }}
        >
          <Loader2 className="spinning" size={36} color="var(--primary)" />
          <p style={{ fontSize: '0.9rem' }}>Loading registered team members from MongoDB...</p>
        </div>
      ) : filteredMembers.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px dashed var(--border-color)',
            borderRadius: 'var(--radius-lg)',
            padding: '3.5rem 2rem',
            textAlign: 'center',
          }}
        >
          <Users size={40} color="#94a3b8" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.35rem' }}>
            {searchQuery
              ? `No team members match "${searchQuery}"`
              : 'No registered team members found'}
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            {searchQuery
              ? 'Try adjusting your search query or department filter.'
              : 'Register new users to collaborate on projects across this workspace.'}
          </p>
        </div>
      ) : (
        <div className="team-grid">
          {filteredMembers.map((member) => (
            <div key={member._id || member.id} className="member-card">
              <div className="member-avatar-box">
                <Avatar
                  src={member.profileImage || member.avatar}
                  name={member.fullName || member.name || member.username}
                  size="lg"
                />
                <span
                  className="online-status-dot online"
                  title="Registered Active Member"
                />
              </div>

              <h3 className="member-name">
                {member.fullName || member.name}
              </h3>
              <div
                style={{
                  fontSize: '0.75rem',
                  color: 'var(--text-muted)',
                  fontWeight: 500,
                  marginBottom: '0.2rem',
                }}
              >
                @{member.username}
              </div>
              <div className="member-role" style={{ textTransform: 'capitalize' }}>
                {member.role || 'user'}
              </div>
              <div className="member-department">
                {member.department || 'Engineering'}
              </div>

              {member.bio && (
                <p
                  style={{
                    fontSize: '0.775rem',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.4,
                    marginBottom: '0.85rem',
                    textAlign: 'center',
                    maxWidth: '240px',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {member.bio}
                </p>
              )}

              <a
                href={`mailto:${member.email}`}
                className="member-contact"
                title="Send email"
              >
                <Mail size={13} />
                <span>{member.email}</span>
              </a>

              {/* Project Membership Information */}
              <div
                style={{
                  width: '100%',
                  padding: '0.6rem 0.75rem',
                  backgroundColor: 'var(--bg-main)',
                  borderRadius: 'var(--radius-sm)',
                  marginBottom: '0.75rem',
                  textAlign: 'left',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: 'var(--text-muted)',
                    marginBottom: '0.35rem',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <FolderKanban size={13} color="var(--primary)" />
                    <span>Projects</span>
                  </span>
                  <span style={{ color: 'var(--text-main)' }}>
                    {member.projectsCount || 0} active
                  </span>
                </div>

                {member.projects && member.projects.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                    {member.projects.slice(0, 2).map((p) => (
                      <span
                        key={p.id}
                        style={{
                          fontSize: '0.675rem',
                          fontWeight: 500,
                          padding: '1px 6px',
                          borderRadius: '4px',
                          backgroundColor: '#eef2ff',
                          color: '#4f46e5',
                          maxWidth: '120px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        title={p.name}
                      >
                        {p.name}
                      </span>
                    ))}
                    {member.projects.length > 2 && (
                      <span
                        style={{
                          fontSize: '0.675rem',
                          color: 'var(--text-muted)',
                        }}
                      >
                        +{member.projects.length - 2} more
                      </span>
                    )}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                    No assigned projects yet
                  </div>
                )}
              </div>

              {/* Stats Footer: Status and Joined Date */}
              <div className="member-stats-row">
                <div className="member-stat-col">
                  <span className="member-stat-val" style={{ color: '#10b981' }}>Active</span>
                  <span className="member-stat-label">Platform</span>
                </div>
                <div className="member-stat-col">
                  <span className="member-stat-val">
                    {member.createdAt
                      ? new Date(member.createdAt).toLocaleDateString([], {
                          month: 'short',
                          year: 'numeric',
                        })
                      : 'Member'}
                  </span>
                  <span className="member-stat-label">Joined</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TeamPage;
