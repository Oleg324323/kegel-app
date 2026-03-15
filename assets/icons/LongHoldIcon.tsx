import * as React from "react";
import Svg, { Rect } from "react-native-svg";
const LongHoldIcon = (props: any) => (
  <Svg
    width={107}
    height={7}
    viewBox="0 0 107 7"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <Rect
      y={7}
      width={7}
      height={107}
      rx={3}
      transform="rotate(-90 0 7)"
      fill={props.color || "#3F444D"}
    />
  </Svg>
);
export default LongHoldIcon;
