import motionFalconLogo from "../../../assets/logos/motion-falcon-logo.png";

export function SignupPoweredBy() {
  return (
    <>
      {/* Motion Falcon Footer - Right Bottom */}
      <div className="motion-falcon-footer right">
        <span>Powered by</span>
        <img
          src={motionFalconLogo}
          alt="Motion Falcon"
          className="motion-falcon-logo"
        />
        <span>Motion Falcon</span>
      </div>
    </>
  );
}
