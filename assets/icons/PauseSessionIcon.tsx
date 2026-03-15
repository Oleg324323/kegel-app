import * as React from "react";
import Svg, { Rect } from "react-native-svg";
const PauseSessionIcon = (props: any) => (
  <Svg
    width={22}
    height={25}
    viewBox="0 0 22 25"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <Rect width={8} height={25} fill="#E5E5E5" />
    <Rect x={14} width={8} height={25} fill="#E5E5E5" />
  </Svg>
);
export default PauseSessionIcon;
