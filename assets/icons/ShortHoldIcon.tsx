import * as React from "react";
import Svg, { Path, Rect } from "react-native-svg";
const ShortHoldIcon = (props: any) => (
  <Svg
    width={105}
    height={27}
    viewBox="0 0 105 27"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <Path
      d="M33.8656 1.1145C32.7115 2.58233 32.7115 4.96237 33.8656 6.43017L48.3243 24.8007C50.6328 27.734 54.3738 27.7329 56.6814 24.7984L71.1344 6.41663C72.2885 4.94884 72.2885 2.5688 71.1344 1.10093C69.9802 -0.366977 68.109 -0.366977 66.9548 1.10093L54.5845 16.8336C53.4304 18.3018 51.559 18.3018 50.4049 16.8336L38.0451 1.1145C36.891 -0.353409 35.02 -0.353409 33.8656 1.1145Z"
      fill={props.color || "#ED0000"}
    />
    <Rect
      x={66}
      y={6.60156}
      width={6.6}
      height={39}
      rx={3}
      transform="rotate(-90 66 6.60156)"
      fill={props.color || "#ED0000"}
    />
    <Rect
      y={6.60156}
      width={6.6}
      height={39}
      rx={3}
      transform="rotate(-90 0 6.60156)"
      fill={props.color || "#ED0000"}
    />
  </Svg>
);
export default ShortHoldIcon;
