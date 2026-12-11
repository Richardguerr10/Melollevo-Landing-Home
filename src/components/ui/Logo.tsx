import part1 from "@/assets/brand/logo-part1.svg";
import part2 from "@/assets/brand/logo-part2.svg";
import part3 from "@/assets/brand/logo-part3.svg";
import white1 from "@/assets/brand/logo-white-part1.svg";
import white2 from "@/assets/brand/logo-white-part2.svg";
import white3 from "@/assets/brand/logo-white-part3.svg";

/**
 * Logo "melollevo.com.co" del diseño: tres grupos vectoriales posicionados igual
 * que en Figma (componente Logo / Logo Blanco). Proporción 164 × 19,16.
 */
const variants = {
  color: [part1, part2, part3],
  white: [white1, white2, white3],
};

export const Logo = ({ variant = "color", width = 164 }: { variant?: "color" | "white"; width?: number }) => {
  const [a, b, c] = variants[variant];
  return (
    <span
      className="relative block shrink-0 overflow-hidden"
      style={{ width, height: (width * 19.161) / 164 }}
      role="img"
      aria-label="Me lo llevo"
    >
      <span className="absolute" style={{ inset: "1.74% 45.75% 17.32% 0" }}>
        <img alt="" src={a} className="block size-full" />
      </span>
      <span className="absolute" style={{ inset: "42.24% -0.01% 18.19% 66.78%" }}>
        <img alt="" src={b} className="block size-full" />
      </span>
      <span className="absolute" style={{ inset: "0 33.73% 0 50.94%" }}>
        <img alt="" src={c} className="block size-full" />
      </span>
    </span>
  );
};
