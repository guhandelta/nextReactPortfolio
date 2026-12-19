import React from 'react';
import Link from 'next/link';
import {
    Collapse,
    Navbar,
    NavbarToggler,
    NavbarBrand,
    Nav,
    NavItem,
    NavLink
    } from 'reactstrap';
import auth0 from '../../services/auth0';
import { isAdminUser } from '../../helpers/authUtils';
import ThemeSwitcher from './ThemeSwitcher';

const BstrNavLink = (props) => {
    const { route, title } = props;  //  .Login} 
    // UPGRADE (Next.js 7 -> 16): Removed nested `<a>` child inside `<Link>`.
    // Since Next.js 13+, `<Link>` renders an `<a>` element directly and throws an error if given an `<a>` child.
    return(
        <Link href={route} className="nav-link port-navbar-link">
            {title}
        </Link>
    )
}

const Login = () => {
  return(
    <span onClick={auth0.login} className="nav-link port-navbar-link clickable"> Login </span>
  )
}

const Logout = () => {
  return(
    <span onClick={auth0.logout} className="nav-link port-navbar-link clickable"> Logout </span>
  )
}

export default class Example extends React.Component {
    constructor(props) {
        super(props);

    this.toggle = this.toggle.bind(this);
    this.state = {
      isOpen: false
    };
  }
  toggle() {
      this.setState({
        isOpen: !this.state.isOpen
      });
    }
    render() {

      const { isAuthenticated, user, className } = this.props;
      const isAdmin = Boolean(isAuthenticated && isAdminUser(user));

    return (
        <div>
        <Navbar className={`port-navbar port-nav-base absolute ${className}`} color="transparent" dark expand="md">
          <NavbarBrand className="port-navbar-brand" href="/">Guhaprasaanth Nandagopal</NavbarBrand>
          <NavbarToggler onClick={this.toggle} />
          <Collapse isOpen={this.state.isOpen} navbar>
            {/* UPGRADE (Bootstrap 4 -> 5 / reactstrap 6 -> 9): Replaced `ml-auto` with `ms-auto` for right-aligned nav items. */}
            <Nav className="ms-auto align-items-md-center" navbar>
              <NavItem  className="port-navbar-item">
                <BstrNavLink route="/" title="Home" />     
              </NavItem>
              <NavItem  className="port-navbar-item">
                <BstrNavLink route="/about" title="About" />     
              </NavItem>
              <NavItem  className="port-navbar-item">
                <BstrNavLink route="/blog" title="Blog" />     
              </NavItem>
              <NavItem  className="port-navbar-item">
                <BstrNavLink route="/portfolios" title="Portfolio" />     
              </NavItem>
              <NavItem  className="port-navbar-item">
                <BstrNavLink route="/videos" title="Videos" />     
              </NavItem>
              <NavItem  className="port-navbar-item">
                <BstrNavLink route="/cv" title="CV" />     
              </NavItem>
              { isAdmin &&
                <NavItem className="port-navbar-item">
                  <BstrNavLink route="/admin" title="Admin" />
                </NavItem>
              }
              { !isAuthenticated &&
                <NavItem  className="port-navbar-item">
                  <Login />     
                </NavItem>
              }
              { isAuthenticated &&
                <NavItem  className="port-navbar-item">
                  <Logout />     
                </NavItem>
              }
              <NavItem className="port-navbar-item port-navbar-theme-item">
                <ThemeSwitcher />
              </NavItem>
            </Nav>
          </Collapse>
        </Navbar>
      </div>
    );
}
}
