import React from 'react';
import BaseLayout from '../components/layouts/BaseLayout';
import { Row, Col, Button, Container } from "reactstrap";
// UPGRADE (React 16 -> 19 / react-typed 1 -> 2): `react-typed` v2 uses a named export `ReactTyped` instead of default `Typed`.
import { ReactTyped } from 'react-typed';

class Index extends React.Component{

    
    constructor(props){
        super(props);

        this.roles=["Tech Lover", "Team Player", "UI Developer", "Full Stack Web Developer", "Nature Enthusiast", "Blockchain Developer", "Dog Lover", "Machine Learning Enthusiast"];
    }
 
    render(){
      const { isAuthenticated, user } = this.props.auth || {}; 
        return(
            <BaseLayout className="cover" {...this.props.auth} headerType="index">
            <div className="main-section">
              <div className="background-image">
                {/* UPGRADE (Next.js 7 -> 16): Updated static image path from `/static/images/...` to `/images/...` (served from `public/images/`). */}
                <img src="/images/background-index.png" alt="Background" />
              </div>
          
              <Container>
                <Row>
                  <Col md="6">
                    <div className="hero-section">
                      <div className={`flipper`}>
                        <div className="back">
                          <div className="hero-section-content">
                            <h2> Full Stack Web Developer </h2>
                            <div className="hero-section-content-intro">
                              Checkout my portfolio and job history.
                            </div>
                          </div>
                          {/* UPGRADE (Next.js 7 -> 16): Updated static image path from `/static/images/...` to `/images/...` (served from `public/images/`). */}
                          <img className="image" src="/images/section-1.png" alt="Developer showcase" />
                          <div className="shadow-custom">
                            <div className="shadow-inner"> </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Col>
                  <Col md="6" className="hero-welcome-wrapper">
                    <div className="hero-welcome-text">
                      <h1>
                        { isAuthenticated && <span>Hello <b>{user?.name || user?.email || 'there'}</b> </span> }
                      </h1>
                      <h2>
                        Welcome to my portfolio website.
                        Get informed, collaborate and discover projects I was working on through the years!
                      </h2>
                    </div>
                    {/* UPGRADE (React 16 -> 19 / react-typed 1 -> 2): Replaced `<Typed>` with `<ReactTyped>`. */}
                    <ReactTyped
                        loop
                        typeSpeed={60}
                        backSpeed={60}
                        backDelay={1000}
                        strings={this.roles}
                        loopCount={0}
                        showCursor  
                        className="self-typed"
                        cursorChar="|"  
                    />
                    <div className="hero-welcome-bio">
                      <h1>
                        Let's take a look on my work.
                      </h1>
                    </div>
                  </Col>
                </Row>
              </Container>
            </div>
          </BaseLayout>
          
        )
    }
}

export default Index; 