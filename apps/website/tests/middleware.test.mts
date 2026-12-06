import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { middleware } from '../middleware.ts';

type Session = { token?: string; userRole?: 'user' | 'host' | 'admin' };

function run(path: string, session: Session = {}) {
  const req = new NextRequest(new URL(path, 'http://localhost:3000'));
  if (session.token) req.cookies.set('token', session.token);
  if (session.userRole) req.cookies.set('userRole', session.userRole);
  const res = middleware(req);
  const location = res.headers.get('location');
  return location ? new URL(location).pathname : 'next';
}

const user: Session = { token: 't', userRole: 'user' };
const host: Session = { token: 't', userRole: 'host' };
const admin: Session = { token: 't', userRole: 'admin' };

describe('middleware: anonymous visitors', () => {
  it('can browse public pages', () => {
    assert.equal(run('/'), 'next');
    assert.equal(run('/events'), 'next');
    assert.equal(run('/auth/login'), 'next');
    assert.equal(run('/auth/admin/login'), 'next');
    assert.equal(run('/auth/new-password?token=abc'), 'next');
  });

  it('are sent to login for protected areas', () => {
    for (const p of ['/admin/dashboard', '/host/events', '/user/events', '/profile', '/create']) {
      assert.equal(run(p), '/auth/login', p);
    }
  });
});

describe('middleware: role isolation', () => {
  it('admin lands on the dashboard and stays inside /admin', () => {
    assert.equal(run('/', admin), '/admin/dashboard');
    assert.equal(run('/events', admin), '/admin/dashboard');
    assert.equal(run('/admin/users', admin), 'next');
    assert.equal(run('/admin/dashboard', admin), 'next');
  });

  it('hosts and users cannot open admin pages', () => {
    assert.equal(run('/admin/dashboard', host), '/unauthorized');
    assert.equal(run('/admin/events', user), '/unauthorized');
  });

  it('users cannot open host pages, hosts cannot open user pages', () => {
    assert.equal(run('/host/events', user), '/unauthorized');
    assert.equal(run('/user/events', host), '/unauthorized');
  });

  it('only hosts and admins can create events', () => {
    assert.equal(run('/create', host), 'next');
    assert.equal(run('/create', user), '/unauthorized');
  });

  it('logged-in users are redirected away from login / sign-up pages', () => {
    assert.equal(run('/auth/login', user), '/user/events');
    assert.equal(run('/auth/signup/user', host), '/host/events');
  });
});
