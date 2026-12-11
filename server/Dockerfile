
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY *.slnx .
COPY API/*.csproj API/
COPY Infrastructure/*.csproj Infrastructure/
COPY Service/*.csproj Service/
COPY Tests/*.csproj Tests/
RUN dotnet restore


COPY . .
RUN dotnet publish API/API.csproj -c Release -o /app --no-restore


FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app .

EXPOSE 8080
ENTRYPOINT ["dotnet", "API.dll"]