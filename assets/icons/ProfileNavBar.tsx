import * as React from "react";
import Svg, { Path } from "react-native-svg";

interface ProfileNavBarProps {
  width?: number;
  height?: number;
  color?: string;
  style?: any;
}

const ProfileNavBar = ({ color = "#9CA3AF", ...props }: ProfileNavBarProps) => (
  <Svg
    width={34}
    height={39}
    viewBox="0 0 34 39"
    fill="none"
    {...props}
  >
    <Path
      d="M16.7847 19.141C21.2419 19.141 24.8552 15.5277 24.8552 11.0705C24.8552 6.61329 21.2419 3 16.7847 3C12.3275 3 8.71423 6.61329 8.71423 11.0705C8.71423 15.5277 12.3275 19.141 16.7847 19.141Z"
      stroke={color}
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M3 36.1125C4.44055 33.7478 6.46518 31.7935 8.87923 30.4376C11.2933 29.0814 14.0156 28.3691 16.7844 28.3691C19.5533 28.3691 22.2755 29.0814 24.6896 30.4376C27.1037 31.7935 29.1281 33.7478 30.5689 36.1125"
      stroke={color}
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);
export default ProfileNavBar;
