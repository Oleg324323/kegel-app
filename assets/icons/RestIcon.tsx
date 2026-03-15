import * as React from "react";
import Svg, { Rect } from "react-native-svg";
const RestIcon = (props: any) => (
  <Svg
    width={24}
    height={31}
    viewBox="0 0 24 31"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <Rect width={6.62725} height={31} rx={3} fill={props.color || "#E5E5E5"} />
    <Rect x={16.6272} width={6.62725} height={31} rx={3} fill={props.color || "#E5E5E5"} />
  </Svg>
);
export default RestIcon;
