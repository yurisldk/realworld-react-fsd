import { IoCreateOutline, IoSettingsSharp } from 'react-icons/io5';
import { NavLink, Outlet, useLoaderData, useRevalidator } from 'react-router';
import type { UserResponse } from '~shared/api/generated/schemas/userResponse.zod';
import { GlobalProgressBar } from '~shared/ui/global-progress-bar/global-progress-bar.ui';
import { UserAvatar } from '~shared/ui/user-avatar/user-avatar.ui';
import type { AppLoaderData } from './app.loader';

export function Layout() {
  const { userData, authStatus } = useLoaderData<AppLoaderData>();
  const revalidator = useRevalidator();
  const { user } = userData || {};

  return (
    <>
      <GlobalProgressBar />
      <nav className="navbar navbar-light">
        <div className="container">
          <NavLink className="navbar-brand" to="/">
            conduit
          </NavLink>
          <ul className="nav navbar-nav pull-xs-right">
            <li className="nav-item">
              <NavLink className="nav-link" to="/" end>
                Home
              </NavLink>
            </li>
            {authStatus === 'unavailable' && (
              <li className="nav-item">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => revalidator.revalidate()}
                  disabled={revalidator.state !== 'idle'}
                >
                  Retry session
                </button>
              </li>
            )}
            {user ? <UserLinks user={user} /> : <GuestLinks />}
          </ul>
        </div>
      </nav>
      <Outlet />
      <footer>
        <div className="container">
          <NavLink className="logo-font" to="/">
            conduit
          </NavLink>
          <span className="attribution">An interactive learning project. Code &amp; design licensed under MIT.</span>
        </div>
      </footer>
    </>
  );
}

type UserLinksProps = {
  user: UserResponse['user'];
};

function UserLinks({ user }: UserLinksProps) {
  const { username, image } = user;

  return (
    <>
      <li className="nav-item">
        <NavLink className="nav-link" to="/editor" end>
          <IoCreateOutline size={16} />
          <span>New Article</span>
        </NavLink>
      </li>
      <li className="nav-item">
        <NavLink className="nav-link" to="/settings">
          <IoSettingsSharp size={16} />
          <span>Settings</span>
        </NavLink>
      </li>
      <li className="nav-item">
        <NavLink className="nav-link" to={`/profile/${username}`}>
          <UserAvatar className="user-pic" image={image} alt={username} />
          <span>{username}</span>
        </NavLink>
      </li>
    </>
  );
}

function GuestLinks() {
  return (
    <>
      <li className="nav-item">
        <NavLink className="nav-link" to="/login">
          Sign in
        </NavLink>
      </li>
      <li className="nav-item">
        <NavLink className="nav-link" to="/register">
          Sign up
        </NavLink>
      </li>
    </>
  );
}
