{
  description = "starter toolchain — the formatter, runtimes, systemfsoftware packages and dependency sandbox the check chain shells out to";

  nixConfig = {
    extra-substituters = "https://nix.systemfsoftware.com";
    extra-trusted-public-keys = "nix-cache-1:wXA8I4DayNW9q6enUyQA/P/nT38pGSTLt374t3gsn7M=";
  };

  inputs = {
    # Follows the core input's nixpkgs.
    nixpkgs.follows = "systemfsoftware/nixpkgs";
    comment-checker = {
      url = "github:systemfsoftware/comment-checker";
      inputs.nixpkgs.follows = "nixpkgs";
    };
    dprint.url = "github:systemfsoftware/dprint";
    pnpm-release-management = {
      url = "github:systemfsoftware/pnpm-release-management/main";
      inputs.nixpkgs.follows = "nixpkgs";
      inputs.comment-checker.follows = "comment-checker";
      inputs.importPnpmLock.follows = "importPnpmLock";
    };
    gritlint = {
      url = "github:systemfsoftware/gritlint";
      inputs.nixpkgs.follows = "nixpkgs";
    };
    systemfsoftware.url = "github:systemfsoftware/systemfsoftware/30b9ea660791876f28d53e6735df000b57e834eb";
    # The pnpm store is hashless: each package's lockfile integrity is its fetch hash, so a lockfile change needs no hash edit.
    importPnpmLock = {
      url = "github:Scrumplex/importPnpmLock.nix";
      inputs.nixpkgs.follows = "nixpkgs";
    };
  };

  outputs = { self, nixpkgs, dprint, comment-checker, pnpm-release-management, gritlint, systemfsoftware, importPnpmLock }:
    let
      systems = [ "x86_64-linux" "aarch64-linux" ];
      forEachSystem = fn: nixpkgs.lib.genAttrs systems (system: fn nixpkgs.legacyPackages.${system});
    in
    {
      packages = forEachSystem (pkgs:
        let
          system = pkgs.stdenv.hostPlatform.system;
          unwrapped = comment-checker.packages.${system}.comment-checker-unwrapped;
          sandboxed = comment-checker.packages.${system}.comment-checker;
          pnpm-store = pnpm-release-management.lib.mkPnpmConsumerStore {
            inherit pkgs;
            pname = "starter";
            src = pkgs.lib.fileset.toSource {
              root = ./.;
              fileset = pkgs.lib.fileset.unions [
                ./pnpm-lock.yaml
                ./pnpm-workspace.yaml
                (pkgs.lib.fileset.fileFilter (file: file.name == "package.json") ./.)
              ];
            };
          };
          sandbox = pnpm-release-management.packages.${system}.sandbox;
          workspace = pnpm-release-management.lib.mkPnpmWorkspacePackages {
            inherit pkgs;
            src = self;
            pname = "starter";
            pnpm = pkgs.pnpm_12;
          };
          gritlintPackage = gritlint.packages.${system}.gritlint;
        in {
          inherit sandbox pnpm-store;
          inherit (workspace) workspace-tarballs;
          sandbox-proofs = pnpm-release-management.packages.${system}.sandbox-proofs;
          comment-checker = sandboxed;
          comment-checker-unwrapped = unwrapped;
          gritlint = gritlintPackage;
        });

      devShells = forEachSystem (pkgs:
        let
          own = self.packages.${pkgs.stdenv.hostPlatform.system};
          playwrightBrowsers = pkgs.playwright-driver.browsers.override {
            withChromium = false;
            withFirefox = false;
            withWebkit = false;
            withFfmpeg = false;
          };
          # The launcher reads only store paths on PATH, the command and the
          # pnpm store, so a bare --pass-env cannot carry the browsers in. A
          # PATH entry whose closure reaches them makes the store path readable.
          playwrightBrowsersAnchor = pkgs.writeShellApplication {
            name = "playwright-browsers-anchor";
            runtimeInputs = [ playwrightBrowsers ];
            text = ":";
          };
        in {
        default = pkgs.mkShell {
          packages = [
            dprint.packages.${pkgs.stdenv.hostPlatform.system}.default
            own.comment-checker
            own.gritlint
            own.sandbox
            pnpm-release-management.packages.${pkgs.stdenv.hostPlatform.system}.release-tools
            pkgs.actionlint
            pkgs.nodejs_26
            pkgs.pnpm_12
            pkgs.deno
          ] ++ pkgs.lib.optionals pkgs.stdenv.hostPlatform.isLinux [ playwrightBrowsersAnchor ];
          SANDBOX_PNPM_STORE = own.pnpm-store;
          shellHook = ''
            git config core.hooksPath .husky
          '';
          env = pkgs.lib.optionalAttrs pkgs.stdenv.hostPlatform.isLinux {
            PLAYWRIGHT_BROWSERS_PATH = "${playwrightBrowsers}";
          };
        };
      });
    };
}
