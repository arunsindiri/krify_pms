// The product introduction beside the sign-in card: the page's h1 and its
// description (Figma "Top Title & Subheading", node 116:11).
function BrandIntro() {
  return (
    <>
      <h1 className="login-title">
        <span className="login-title-line">Manage Projects. </span>
        <span className="login-title-line">
          Drive <span className="login-title-accent">Delivery.</span>
        </span>
      </h1>
      <p className="login-lede">
        Plan, track, and deliver projects with your team in one connected
        workspace.
      </p>
    </>
  )
}

export default BrandIntro
