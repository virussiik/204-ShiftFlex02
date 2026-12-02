import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BadgeCheck, MapPin, Star, Trophy } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useApp } from '../context/AppContext';

export function PublicProfilePage() {
  const { id } = useParams();
  const { language, t } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest(`/users/${id}/public-profile`)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="sf-surface rounded-3xl h-64 animate-pulse" />
      </div>
    );
  }

  if (!data?.user) {
    return <div className="max-w-4xl mx-auto px-4 py-14 text-center">Profile not found</div>;
  }

  const { user, profile, openJobs, reviews } = data;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="sf-surface rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start gap-5">
        <img
          src={profile?.logo_url || user.avatar_url || `https://api.dicebear.com/9.x/notionists/svg?seed=${user.id}`}
          alt={user.full_name}
          className="w-20 h-20 rounded-2xl object-cover sf-elevated border border-[var(--border-strong)]"
        />
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-display font-extrabold">
              {user.role === 'employer' ? profile?.company_name : user.full_name}
            </h1>
            {(user.is_verified || profile?.verified_business) && (
              <BadgeCheck className="w-5 h-5 text-[#5D8700] dark:text-[#C8F169]" />
            )}
          </div>
          <div className="text-xs text-[var(--text-secondary)] flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> {user.city}
            </span>
            <span className="inline-flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {profile?.rating_avg ? profile.rating_avg.toFixed(1) : 'New'} ({profile?.rating_count || 0})
            </span>
            {user.role === 'worker' && (
              <span className="inline-flex items-center gap-1 font-semibold text-[#5D8700] dark:text-[#C8F169]">
                <Trophy className="w-3.5 h-3.5" /> Lvl {profile?.level} · {profile?.completed_shifts_count} {t.quests.completedShifts.toLowerCase()}
              </span>
            )}
          </div>
          {profile?.headline && <p className="text-sm font-semibold">{profile.headline}</p>}
          {(profile?.bio || profile?.description) && (
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {profile.bio || profile.description}
            </p>
          )}
          {profile?.skills?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {profile.skills.map((s: string) => (
                <span key={s} className="px-2.5 py-1 rounded-lg sf-elevated text-xs font-medium">
                  {s}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {openJobs?.length > 0 && (
        <div className="sf-surface rounded-3xl p-6 space-y-3">
          <h2 className="text-lg font-display font-bold">{t.employer.activeVacancies}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {openJobs.map((j: any) => (
              <Link key={j.id} to={`/jobs/${j.id}`} className="sf-elevated rounded-2xl p-4 hover:border-[#C8F169] border">
                <div className="font-bold text-sm">{language === 'uk' ? j.title_uk || j.title : j.title}</div>
                <div className="text-xs text-[var(--text-muted)] font-mono-num mt-1">
                  {j.shift_date} · {j.pay_amount} {t.common.uah}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="sf-surface rounded-3xl p-6 space-y-3">
        <h2 className="text-lg font-display font-bold">
          {language === 'uk' ? 'Відгуки' : 'Reviews'} ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            {language === 'uk' ? 'Поки що немає відгуків.' : 'No reviews yet.'}
          </p>
        ) : (
          <div className="space-y-2.5">
            {reviews.map((r: any) => (
              <div key={r.id} className="sf-elevated rounded-2xl p-4 space-y-1 text-xs">
                <div className="flex items-center justify-between font-bold">
                  <span>{r.reviewer_name}</span>
                  <span className="inline-flex items-center gap-1 text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-current" /> {r.rating}
                  </span>
                </div>
                {r.comment && <p className="text-[var(--text-secondary)] text-sm">{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
