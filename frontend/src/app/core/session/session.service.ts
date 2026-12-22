import { computed, inject, Injectable, signal } from '@angular/core';
import { Api } from '../../api/api';
import { getSession } from '../../api/fn/auth/get-session';
import { ClubRole } from '../../api/models/club-role';
import { Membership } from '../../api/models/membership';
import { Session } from '../../api/models/session';

const GUEST_SESSION: Session = {
  authenticated: false,
  demo: false,
  memberships: [],
};

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly api = inject(Api);

  private readonly _session = signal<Session>(GUEST_SESSION);
  private readonly _loaded = signal(false);
  private readonly _loading = signal(false);

  readonly session = this._session.asReadonly();
  readonly loaded = this._loaded.asReadonly();
  readonly loading = this._loading.asReadonly();

  readonly authenticated = computed(() => this._session().authenticated);
  readonly user = computed(() => this._session().user ?? null);
  readonly memberships = computed(() => this._session().memberships);
  readonly isDemo = computed(() => this._session().demo);

  private inflight: Promise<Session> | null = null;

  async load(): Promise<Session> {
    if (this.inflight) {
      return this.inflight;
    }

    this._loading.set(true);
    this.inflight = this.api
      .invoke(getSession)
      .then((session) => {
        const normalized: Session = {
          authenticated: Boolean(session?.authenticated),
          demo: Boolean(session?.demo),
          memberships: Array.isArray(session?.memberships) ? session.memberships : [],
          user: session?.user,
        };
        this._session.set(normalized);
        this._loaded.set(true);
        return normalized;
      })
      .catch(() => {
        this._session.set(GUEST_SESSION);
        this._loaded.set(true);
        return GUEST_SESSION;
      })
      .finally(() => {
        this._loading.set(false);
        this.inflight = null;
      });

    return this.inflight;
  }

  async ensureLoaded(): Promise<Session> {
    if (this._loaded()) {
      return this._session();
    }
    return this.load();
  }

  setSession(session: Session): void {
    this._session.set({
      authenticated: session.authenticated,
      demo: session.demo,
      memberships: session.memberships ?? [],
      user: session.user,
    });
    this._loaded.set(true);
  }

  clear(): void {
    this._session.set(GUEST_SESSION);
    this._loaded.set(true);
  }

  membershipFor(clubId: string | null | undefined): Membership | null {
    if (!clubId) {
      return null;
    }
    return this._session().memberships.find((m) => m.clubId === clubId) ?? null;
  }

  roleFor(clubId: string | null | undefined): ClubRole | null {
    return this.membershipFor(clubId)?.role ?? null;
  }

  isMember(clubId: string | null | undefined): boolean {
    return this.membershipFor(clubId) !== null;
  }

  isOwner(clubId: string | null | undefined): boolean {
    return this.roleFor(clubId) === 'OWNER';
  }
}
